import type { Locale } from "@/lib/i18n";
import type { StreetCustomization } from "@/lib/scene/customization";

type ShareImageInput = { ownerName: string; url: string; locale: Locale; customization: StreetCustomization };

function fittedFont(context: CanvasRenderingContext2D, value: string, maxWidth: number, start: number): void {
  for (let size = start; size >= 40; size -= 2) {
    context.font = `700 ${size}px Alexandria, Arial, sans-serif`;
    if (context.measureText(value).width <= maxWidth) return;
  }
}

export async function downloadStreetShareImage({ ownerName, url, locale, customization }: ShareImageInput): Promise<void> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");

  const sky = context.createLinearGradient(0, 0, 0, 1920);
  sky.addColorStop(0, customization.atmosphere === "sunset" ? "#30233a" : customization.atmosphere === "suhoor" ? "#172a39" : "#10182b");
  sky.addColorStop(1, customization.atmosphere === "sunset" ? "#644761" : customization.atmosphere === "suhoor" ? "#31515b" : "#26314b");
  context.fillStyle = sky;
  context.fillRect(0, 0, 1080, 1920);

  for (let index = 0; index < 35; index += 1) {
    const x = 46 + (index * 173) % 990;
    const y = 100 + (index * 251) % 1050;
    context.fillStyle = index % 3 === 0 ? "#f5e5c8" : "#e9b65b";
    context.globalAlpha = 0.35 + (index % 4) * 0.12;
    context.beginPath();
    context.arc(x, y, index % 5 === 0 ? 4 : 2, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;

  context.textAlign = "center";
  context.direction = locale === "en" ? "ltr" : "rtl";
  context.fillStyle = "#e9b65b";
  context.font = "700 58px Alexandria, Arial, sans-serif";
  context.fillText(locale === "en" ? "HARATNA" : "حارتنا", 540, 180);
  context.fillStyle = "#f5e5c8";
  fittedFont(context, ownerName, 900, 88);
  context.fillText(locale === "en" ? `${ownerName}'s street` : `حارة ${ownerName}`, 540, 310);

  context.fillStyle = "#e9b65b";
  context.beginPath();
  context.arc(835, 505, 92, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#18233a";
  context.beginPath();
  context.arc(868, 475, 86, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#a98563";
  context.beginPath();
  context.ellipse(540, 1420, 465, 90, 0, 0, Math.PI * 2);
  context.fill();
  const houseColors = customization.buildingPalette === "terracotta" ? ["#b96d51", "#ce8964", "#a95746"] : customization.buildingPalette === "blue" ? ["#657b98", "#8593a6", "#5d7189"] : ["#c18c65", "#d4ac7b", "#b97b5e"];
  const houses = [
    { x: 105, y: 910, width: 280, height: 460, color: houseColors[0] },
    { x: 390, y: 790, width: 300, height: 580, color: houseColors[1] },
    { x: 695, y: 940, width: 280, height: 430, color: houseColors[2] },
  ];
  for (const house of houses) {
    context.fillStyle = house.color;
    context.fillRect(house.x, house.y, house.width, house.height);
    context.fillStyle = "#e8c69a";
    context.fillRect(house.x - 10, house.y - 22, house.width + 20, 30);
    context.fillStyle = "#efb861";
    for (let windowIndex = 0; windowIndex < 4; windowIndex += 1) {
      const column = windowIndex % 2;
      const row = Math.floor(windowIndex / 2);
      context.fillRect(house.x + 55 + column * 125, house.y + 85 + row * 145, 65, 80);
    }
    context.fillStyle = "#81513f";
    context.fillRect(house.x + house.width / 2 - 36, house.y + house.height - 120, 72, 120);
  }

  context.strokeStyle = "#e9b65b";
  context.lineWidth = 7;
  for (const y of [735, 880, 1020]) {
    context.beginPath();
    context.moveTo(110, y);
    context.quadraticCurveTo(540, y + 100, 970, y);
    context.stroke();
    for (let index = 0; index < 9; index += 1) {
      const x = 150 + index * 98;
      const sag = 100 * (1 - Math.pow((x - 540) / 430, 2));
      context.fillStyle = ["#e9b65b", "#397d77", "#ac5941"][index % 3];
      context.beginPath();
      context.moveTo(x - 18, y + sag + 9);
      context.lineTo(x + 18, y + sag + 9);
      context.lineTo(x, y + sag + 54);
      context.closePath();
      context.fill();
    }
  }

  context.fillStyle = "#f5e5c8";
  context.font = "500 45px Alexandria, Arial, sans-serif";
  context.fillText(locale === "en" ? "Come hang a decoration for me" : "تعالى علّق زينة في حارتي", 540, 1595);
  context.font = "500 29px Arial, sans-serif";
  context.direction = "ltr";
  context.fillText(url, 540, 1665, 940);
  context.font = "500 26px Arial, sans-serif";
  context.fillStyle = "#e9b65b";
  context.fillText("HARATNA", 540, 1790);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Image unavailable")), "image/png");
  });
  const imageUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = imageUrl;
  link.download = "haratna-street.png";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(imageUrl), 60_000);
}
