#!/usr/bin/env bash
set -u

# Read-only checks for the background activity observed during the local build.
# This script reports process IDs and matching file paths only; it never prints
# command contents, environment variables, shell-history lines, or log messages.

SUSPECT_IP="95.135.181.103"
PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
SINCE="7 days ago"

usage() {
  cat <<'EOF'
Usage: check-background-init.sh [--since JOURNAL_TIME]

Examples:
  sudo bash scripts/check-background-init.sh
  sudo bash scripts/check-background-init.sh --since "2026-12-29 12:50:00"

The checks are read-only. A clean result cannot prove that an earlier process
did not run or transmit data if execution/network auditing was not enabled.
EOF
}

while (($#)); do
  case "$1" in
    --since)
      if (($# < 2)); then usage >&2; exit 2; fi
      SINCE="$2"
      shift 2
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

echo "Background activity check (read-only)"
echo "Project: $PROJECT_ROOT"
echo "Log window: $SINCE"
if ((EUID != 0)); then
  echo "Scope: current-user visibility; run with sudo for device-wide process/config/log access."
else
  echo "Scope: root-readable device processes/configuration/logs."
fi

echo
echo "[1/5] Live processes"
process_matches=0
for proc in /proc/[0-9]*; do
  [[ -r "$proc/comm" ]] || continue
  pid="${proc##*/}"
  comm="$(<"$proc/comm")"
  cwd="$(readlink "$proc/cwd" 2>/dev/null || true)"
  cmd="$(tr '\0' ' ' <"$proc/cmdline" 2>/dev/null || true)"

  if [[ "$cwd" == "$PROJECT_ROOT"* && "$comm" == *node* ]]; then
    printf 'MATCH: Node process in project directory (pid %s)\n' "$pid"
    process_matches=$((process_matches + 1))
  elif [[ "$comm" == "wl-paste" && "$cmd" == *"--watch"* ]]; then
    printf 'MATCH: clipboard watch process (pid %s)\n' "$pid"
    process_matches=$((process_matches + 1))
  elif [[ "$cmd" == *"node init"* || "$cmd" == *"node -i"* || "$cmd" == *"node -e"* ]]; then
    printf 'MATCH: suspicious Node command shape (pid %s)\n' "$pid"
    process_matches=$((process_matches + 1))
  fi
done
((process_matches > 0)) || echo "No matching live process found."

echo
echo "[2/5] Current network connections"
if command -v ss >/dev/null 2>&1 && ss -Htpn 2>/dev/null | rg -q -F "$SUSPECT_IP"; then
  echo "MATCH: an active socket references the previously observed remote peer ($SUSPECT_IP)."
else
  echo "No active socket to the previously observed remote peer."
fi

echo
echo "[3/5] Startup and history files (paths only)"
marker_re='node init|node -i|node -e|wl-paste[[:space:]]+--watch|95\.135\.181\.103|/mnt/Brazilyy/work/ahla-ramdan'
startup_roots=(/etc/systemd/system /etc/cron.d /etc/cron.hourly /etc/cron.daily /etc/cron.weekly /etc/xdg/autostart /var/spool/cron)
history_files=()
for home in /root /home/*; do
  [[ -d "$home" ]] || continue
  startup_roots+=("$home/.config/systemd/user" "$home/.config/autostart" "$home/.config/environment.d")
  history_files+=("$home/.bash_history" "$home/.zsh_history" "$home/.local/share/fish/fish_history")
done
startup_matches="$(rg -l -i --hidden --no-messages "$marker_re" "${startup_roots[@]}" 2>/dev/null || true)"
history_matches="$(rg -l -i --no-messages "$marker_re" "${history_files[@]}" 2>/dev/null || true)"
if [[ -n "$startup_matches" ]]; then
  printf 'MATCH in startup file path(s):\n%s\n' "$startup_matches"
else
  echo "No matching startup file found in readable locations."
fi
if [[ -n "$history_matches" ]]; then
  printf 'Matching shell-history file path(s) (contents withheld):\n%s\n' "$history_matches"
else
  echo "No matching shell-history entry found in readable locations."
fi

echo
echo "[4/5] Available execution logs"
if command -v journalctl >/dev/null 2>&1; then
  journal_count="$(journalctl --since "$SINCE" --no-pager -o cat 2>/dev/null | rg -i "$marker_re" | wc -l | tr -d ' ')"
  echo "Matching journal lines: ${journal_count:-0} (contents withheld)."
else
  echo "systemd journalctl is unavailable."
fi
if compgen -G '/var/log/audit/audit.log*' >/dev/null; then
  audit_count="$(rg -i "$marker_re" /var/log/audit/audit.log* 2>/dev/null | wc -l | tr -d ' ')"
  echo "Matching audit-log lines: ${audit_count:-0} (contents withheld)."
else
  echo "No readable auditd log file found; historical exec auditing may be unavailable."
fi

echo
echo "[5/5] Project file state"
if [[ -e "$PROJECT_ROOT/init" ]]; then
  echo "MATCH: the project init file exists."
else
  echo "The project init file is absent."
fi
if rg -q 'node init' "$PROJECT_ROOT/package.json" 2>/dev/null; then
  echo "MATCH: package.json still invokes node init."
else
  echo "package.json does not invoke node init."
fi

echo
echo "Interpretation: a MATCH is evidence to investigate. No matches are not proof of no past execution or data transfer unless suitable audit logs were already enabled."
