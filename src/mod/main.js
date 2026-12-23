const electron = require("electron");
const fs = require("fs");
const path = require("path");
const process = require("process");
const sanitize = require("sanitize-filename");
const axios = require("axios");

// При запуске из скрипта/терминала stdout или stderr могут быть уже закрыты.
// Без обработчика EPIPE превращается в uncaughtException, и electron-log
// зацикливает запись ошибок, забивая лог и нагружая процессор.
const ignoreBrokenPipeError = (error) => {
  if (error && error.code === "EPIPE") return;
};
if (process.stdout && typeof process.stdout.on === "function") {
  process.stdout.on("error", ignoreBrokenPipeError);
}
if (process.stderr && typeof process.stderr.on === "function") {
  process.stderr.on("error", ignoreBrokenPipeError);
}

// ffmpeg-static (либа которая бандлит бинарники ffmpeg)
const pathToFfmpeg = require("ffmpeg-static").replaceAll("app.asar", "app.asar.unpacked");
const { exec } = require("child_process");
console.log("bundled ffmpeg binary path:", pathToFfmpeg);

const appFolder = electron.app.getPath("userData");
const settingsFilePath = path.join(appFolder, "mod_settings.json");
const settingsBackupPath = `${settingsFilePath}.bak`;
const defaultDownloadPath = path.join(appFolder, "Downloads");

// Создание папок для настроек и загрузок до первого обращения к файлам.
try {
  fs.mkdirSync(appFolder, { recursive: true });
  console.log("mod_settings directory created successfully!");
} catch (error) {
  console.error("Failed to create mod_settings directory:", error);
}

try {
  fs.mkdirSync(defaultDownloadPath, { recursive: true });
  console.log("Default download directory created successfully!");
} catch (error) {
  console.error("Failed to create default download directory:", error);
}

function parseSettingsFile(filePath) {
  try {
    const raw = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
  } catch (error) {
    if (fs.existsSync(filePath)) {
      console.warn(`Failed to read settings from ${path.basename(filePath)}:`, error.message);
    }
  }
  return null;
}

let settingsCache = null;

function persistSettings() {
  if (!settingsCache) return;

  try {
    const json = JSON.stringify(settingsCache, null, 2);
    const tempPath = `${settingsFilePath}.tmp`;
    fs.writeFileSync(tempPath, json, "utf8");
    try {
      fs.renameSync(tempPath, settingsFilePath);
    } catch {
      fs.writeFileSync(settingsFilePath, json, "utf8");
      if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    }

    try {
      fs.writeFileSync(settingsBackupPath, json, "utf8");
    } catch (error) {
      console.warn("Failed to write settings backup:", error);
    }
  } catch (error) {
    console.error("Failed to save settings:", error);
  }
}

function loadSettings() {
  if (settingsCache) return settingsCache;

  const primary = parseSettingsFile(settingsFilePath);
  const backup = parseSettingsFile(settingsBackupPath);
  const loaded = primary ?? backup ?? {};
  let needsSave = !primary || !backup;

  if (typeof loaded.downloadFolderPath !== "string" || !loaded.downloadFolderPath) {
    loaded.downloadFolderPath = defaultDownloadPath;
    needsSave = true;
  }

  settingsCache = loaded;
  if (needsSave) persistSettings();
  return settingsCache;
}

loadSettings();

// window API - запрос настроек пользователя
electron.ipcMain.handle("yandexMusicMod.getStorageValue", (_ev, key) => {
  const settings = loadSettings();
  return settings[key] !== undefined ? settings[key] : null;
});

// window API - установка настроек пользователя
electron.ipcMain.on("yandexMusicMod.setStorageValue", (_ev, key, value) => {
  const settings = loadSettings();
  settings[key] = value;
  persistSettings();

  electron.BrowserWindow.getAllWindows().forEach((window) =>
    window.webContents.send("yandexMusicMod.storageValueUpdated", key, value),
  );
});

// window API - выбор папки для загрузки треков
electron.ipcMain.handle("yandexMusicMod.selectDownloadFolder", async (_ev) => {
  const result = await electron.dialog.showOpenDialog({
    properties: ["openDirectory"],
    title: "Выберите папку для загрузки треков",
  });

  if (result.canceled || !result.filePaths.length) {
    return { success: false, path: null };
  }

  return { success: true, path: result.filePaths[0] };
});

// window API - открытие папки для загрузки треков
electron.ipcMain.handle("yandexMusicMod.openFolder", async (_ev, folderPath) => {
  try {
    const error = await electron.shell.openPath(folderPath);
    if (error) return { success: false, error };
    return { success: true };
  } catch (error) {
    console.error("Failed to open folder:", error);
    return { success: false, error: error.message };
  }
});

// window API - загрузка трека
electron.ipcMain.handle(
  "yandexMusicMod.downloadTrack",
  async (_ev, downloadInfo, trackMeta, customDownloadPath = null) => {
    console.log("Backend get download request: ", downloadInfo.url);

    let saveFolder;
    if (process.platform === "win32") {
      saveFolder = process.env.USERPROFILE + "\\YandexMod Download";
    } else {
      saveFolder = (process.env.HOME || process.env.USERPROFILE) + "/YandexMod Download";
    }

    if (customDownloadPath) {
      saveFolder = customDownloadPath;
    } else {
      saveFolder = loadSettings().downloadFolderPath || saveFolder;
    }

    if (!fs.existsSync(saveFolder)) {
      fs.mkdirSync(saveFolder, { recursive: true });
    }

    // Generate filename from trackMeta or use default
    const fileExtension = downloadInfo.codec.includes("flac") ? "flac" : "mp3";
    const trackFileName = sanitize(
      `${trackMeta.artists.map((a) => a.name).join(", ")} - ${trackMeta.title} ${trackMeta.version || ""}`,
    )
      .trim()
      .substring(0, 250);
    const trackFilePath = path.join(saveFolder, `${trackFileName}.${fileExtension}`);
    const trackTempFilePath = path.join(saveFolder, `${Math.random().toString(36).substring(2, 7)}.${fileExtension}`);
    const trackCoverPath = path.join(saveFolder, `${trackFileName}.jpg`);

    try {
      // Download file using axios with arraybuffer response type
      const response = await axios.get(downloadInfo.url, {
        responseType: "arraybuffer",
        validateStatus: () => true, // Following neverthrow integration pattern
      });

      if (response.status !== 200) {
        console.error(`Download failed with status: ${response.status}`);
        return { ok: false, error: "Download failed" };
      }

      // Decrypt the data using the decryptYandexAudio function
      const decryptedData = await decryptYandexAudio(response.data, downloadInfo.key);

      // Write decrypted data to file before ffmpeg starts reading it
      await fs.promises.writeFile(trackFilePath, Buffer.from(decryptedData));
      console.log("Download and Decryption Completed");

      // 2. Copy/reencode audio using direct ffmpeg command
      await new Promise((resolve, reject) => {
        const ffmpegArgs = ["-i", JSON.stringify(trackFilePath), "-y", JSON.stringify(trackTempFilePath)];
        const command = `${JSON.stringify(pathToFfmpeg)} ${ffmpegArgs.join(" ")}`;

        console.log("Executing FFmpeg command:", command);

        exec(command, (error, stdout, stderr) => {
          if (error) {
            console.error("FFmpeg stderr:", stderr);
            console.error("FFmpeg error:", error);
            reject(new Error(`FFmpeg process failed. Command: ${command}. Error: ${error.message}`));
          } else {
            resolve();
          }
        });
      });

      // Build ffmpeg arguments for adding metadata and cover
      const ffmpegArgs = ["-i", JSON.stringify(trackTempFilePath)];

      // === Download cover art ===
      if (trackMeta.coverUri) {
        try {
          const url = `https://${trackMeta.coverUri.replaceAll("%%", "orig")}`;
          const coverResponse = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 });
          fs.writeFileSync(trackCoverPath, coverResponse.data);

          ffmpegArgs.push("-i", JSON.stringify(trackCoverPath));
          ffmpegArgs.push("-map", "0:a", "-map", "1:v", "-y");
        } catch (err) {
          console.warn("Failed to download cover art:", err);
        }
      }

      // Add metadata
      ffmpegArgs.push("-c", "copy");
      ffmpegArgs.push("-id3v2_version", "3");

      if (trackMeta.title) {
        ffmpegArgs.push("-metadata", JSON.stringify(`title=${trackMeta.title}`));
      }
      if (trackMeta.version) {
        ffmpegArgs.push("-metadata", JSON.stringify(`subtitle=${trackMeta.version}`));
      }
      if (trackMeta.artists && trackMeta.artists.length > 0) {
        ffmpegArgs.push("-metadata", JSON.stringify(`artist=${trackMeta.artists.map((a) => a.name).join("/")}`));
      }
      if (trackMeta.albums?.[0]?.title) {
        ffmpegArgs.push("-metadata", JSON.stringify(`album=${trackMeta.albums[0].title}`));
      }
      if (trackMeta.albums?.[0]?.genre) {
        ffmpegArgs.push("-metadata", JSON.stringify(`genre=${trackMeta.albums[0].genre}`));
      }
      if (trackMeta.albums?.[0]?.trackPosition?.index) {
        ffmpegArgs.push("-metadata", JSON.stringify(`track=${trackMeta.albums[0].trackPosition.index}`));
      }
      if (trackMeta.albums?.[0]?.year) {
        ffmpegArgs.push("-metadata", JSON.stringify(`date=${trackMeta.albums[0].year}`));
      }
      if (trackMeta.albums?.[0]?.releaseDate) {
        ffmpegArgs.push("-metadata", JSON.stringify(`releaseDate=${trackMeta.albums[0].releaseDate}`));
      }
      ffmpegArgs.push("-metadata", JSON.stringify("encoded_by=yandexMusicMod"));

      ffmpegArgs.push(JSON.stringify(trackFilePath));

      console.log("ffmpegArgs", ffmpegArgs);

      // Execute ffmpeg command to add metadata and cover
      await new Promise((resolve, reject) => {
        const command = `${JSON.stringify(pathToFfmpeg)} ${ffmpegArgs.join(" ")}`;

        console.log("Executing FFmpeg metadata command:", command);

        exec(command, (error, stdout, stderr) => {
          if (error) {
            console.error("FFmpeg metadata stderr:", stderr);
            console.error("FFmpeg metadata error:", error);
            reject(new Error(`FFmpeg metadata process failed. Command: ${command}. Error: ${error.message}`));
          } else {
            // Clean up temporary files
            if (fs.existsSync(trackTempFilePath)) {
              fs.unlinkSync(trackTempFilePath);
            }

            resolve();
          }
        });

        console.log("Download completed.");
      });
    } catch (err) {
      console.error("Download or decryption failed:", err);
      return { ok: false, error: "Download or decryption failed: " + err };
    }

    return { ok: true };
  },
);

// window API - открытие папки для загрузки треков
electron.ipcMain.on("yandexMusicMod.openDownloadDirectory", async (_ev) => {
  let saveFolder;
  if (process.platform === "win32") {
    saveFolder = process.env.USERPROFILE + "\\YandexMod Download";
  } else {
    saveFolder = (process.env.HOME || process.env.USERPROFILE) + "/YandexMod Download";
  }

  saveFolder = loadSettings().downloadFolderPath || saveFolder;

  const error = await electron.shell.openPath(saveFolder);
  if (error) console.error("Failed to open download directory:", error);
});

// window API - универсальный axios запрос
electron.ipcMain.handle("yandexMusicMod.axios", async (_ev, config) => {
  const client = axios.create({
    validateStatus: () => true,
  });

  const response = await client(config);

  return {
    success: true,
    data: response.data,
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  };
});

  // window API - импорт фона по ссылке (YouTube, страницы с og:image, прямые картинки)
  const BACKGROUND_IMPORT_MAX_BYTES = 25 * 1024 * 1024;
  const BACKGROUND_IMPORT_TIMEOUT_MS = 20000;
  const BACKGROUND_IMPORT_USER_AGENT =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0 Safari/537.36";

  function isPrivateBackgroundHost(hostname) {
    const host = String(hostname || "")
      .toLowerCase()
      .replace(/^\[|\]$/g, "");
    if (!host) return true;
    if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true;
    if (host === "::1" || host === "0:0:0:0:0:0:0:1") return true;
    if (/^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host) || /^169\.254\./.test(host)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(host)) return true;
    if (/^(fc|fd|fe80:)/.test(host)) return true;
    return false;
  }

  function parseBackgroundLink(raw) {
    try {
      let value = String(raw || "").trim();
      if (!/^[a-z][a-z0-9+.-]*:/i.test(value)) value = "https://" + value;
      const parsed = new URL(value);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
      if (isPrivateBackgroundHost(parsed.hostname)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function getYouTubeVideoId(parsed) {
    const host = parsed.hostname.toLowerCase();
    const rawId =
      host === "youtu.be"
        ? parsed.pathname.split("/").filter(Boolean)[0]
        : /(^|\.)youtube\.com$/.test(host)
          ? parsed.pathname === "/watch"
            ? parsed.searchParams.get("v")
            : (parsed.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?#]+)/) || [])[1]
          : null;
    return rawId && /^[A-Za-z0-9_-]{6,20}$/.test(rawId) ? rawId : null;
  }

  function decodeBackgroundHtml(value) {
    return String(value || "")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#0*39;|&apos;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
        try {
          return String.fromCodePoint(parseInt(hex, 16));
        } catch {
          return "";
        }
      })
      .replace(/&#(\d+);/g, (_m, num) => {
        try {
          return String.fromCodePoint(Number(num));
        } catch {
          return "";
        }
      });
  }

  function getHtmlAttr(tag, name) {
    const match = tag.match(new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i"));
    return match ? decodeBackgroundHtml(match[1] ?? match[2] ?? match[3] ?? "") : "";
  }

  function extractBackgroundImageCandidates(html, pageUrl) {
    const candidates = [];
    const metaTags = html.match(/<meta\b[^>]*>/gi) || [];
    for (const tag of metaTags) {
      const key = (getHtmlAttr(tag, "property") || getHtmlAttr(tag, "name") || getHtmlAttr(tag, "itemprop")).toLowerCase();
      if (
        key === "og:image" ||
        key === "og:image:url" ||
        key === "og:image:secure_url" ||
        key === "twitter:image" ||
        key === "twitter:image:src" ||
        key === "image"
      ) {
        const content = getHtmlAttr(tag, "content").trim();
        if (content) candidates.push(content);
      }
    }
    const linkTags = html.match(/<link\b[^>]*>/gi) || [];
    for (const tag of linkTags) {
      const rel = getHtmlAttr(tag, "rel").toLowerCase();
      if (rel.includes("image_src")) {
        const href = getHtmlAttr(tag, "href").trim();
        if (href) candidates.push(href);
      }
    }
    const resolved = [];
    for (const candidate of candidates) {
      if (!candidate || candidate.startsWith("data:")) continue;
      try {
        const absolute = new URL(candidate, pageUrl).toString();
        const parsed = parseBackgroundLink(absolute);
        if (parsed && !resolved.includes(parsed.toString())) resolved.push(parsed.toString());
      } catch {
        // пропускаем некорректную ссылку
      }
    }
    return resolved;
  }

  function extractBackgroundPageTitle(html) {
    const match = html.match(/<title[^>]*>([\s\S]{0,300}?)<\/title>/i);
    if (!match) return "";
    return decodeBackgroundHtml(match[1].replace(/<[^>]+>/g, " "))
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 70);
  }

  function detectBackgroundImageMime(buffer, contentType, url) {
    const header = String(contentType || "").split(";")[0].trim().toLowerCase();
    if (header.startsWith("image/") && header !== "image/*") return header;

    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
    if (buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return "image/png";
    if (buffer.length >= 6 && buffer.subarray(0, 4).toString("ascii") === "GIF8") return "image/gif";
    if (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
      return "image/webp";
    }
    if (buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp") return "image/avif";
    if (/^\s*(<\?xml[\s\S]*?)?<svg[\s>]/i.test(buffer.subarray(0, 1024).toString("utf8"))) {
      return "image/svg+xml";
    }

    try {
      const ext = (new URL(url).pathname.split(".").pop() || "").toLowerCase();
      const byExt = {
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        png: "image/png",
        webp: "image/webp",
        gif: "image/gif",
        svg: "image/svg+xml",
        avif: "image/avif",
        bmp: "image/bmp",
      };
      return byExt[ext] || null;
    } catch {
      return null;
    }
  }

  async function fetchBackgroundResource(url, accept) {
    const response = await axios.get(url, {
      responseType: "arraybuffer",
      timeout: BACKGROUND_IMPORT_TIMEOUT_MS,
      maxContentLength: BACKGROUND_IMPORT_MAX_BYTES,
      maxBodyLength: BACKGROUND_IMPORT_MAX_BYTES,
      maxRedirects: 5,
      validateStatus: () => true,
      headers: {
        "User-Agent": BACKGROUND_IMPORT_USER_AGENT,
        Accept: accept || "*/*",
        "Accept-Language": "ru-RU,ru;q=0.9,en;q=0.8",
      },
    });

    const buffer = Buffer.from(response.data);
    if (buffer.length > BACKGROUND_IMPORT_MAX_BYTES) throw new Error("Файл больше 25 МБ");
    return {
      status: response.status,
      contentType: String(response.headers["content-type"] || ""),
      buffer,
    };
  }

  async function importBackgroundFromUrlInner(parsed, depth) {
    if (depth > 2) return { ok: false, error: "Слишком много перенаправлений на картинку" };

    const videoId = getYouTubeVideoId(parsed);
    if (videoId) {
      for (const file of ["maxresdefault.jpg", "hqdefault.jpg", "mqdefault.jpg"]) {
        const thumbUrl = `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/${file}`;
        try {
          const res = await fetchBackgroundResource(thumbUrl, "image/*");
          if (res.status >= 200 && res.status < 300 && res.buffer.length > 100) {
            const mime = detectBackgroundImageMime(res.buffer, res.contentType, thumbUrl) || "image/jpeg";
            return {
              ok: true,
              name: `YouTube — ${videoId}`,
              mimeType: mime,
              dataUrl: `data:${mime};base64,${res.buffer.toString("base64")}`,
              sourceUrl: thumbUrl,
              bytes: res.buffer.length,
            };
          }
        } catch {
          // пробуем следующее качество обложки
        }
      }
      return { ok: false, error: "Не удалось получить обложку видео YouTube" };
    }

    const res = await fetchBackgroundResource(parsed.toString(), "image/*,text/html;q=0.9,*/*;q=0.8");
    if (res.status < 200 || res.status >= 300) {
      return { ok: false, error: `Сайт ответил кодом ${res.status}` };
    }

    const contentType = res.contentType.toLowerCase();
    const looksLikeHtml =
      contentType.includes("text/html") ||
      contentType.includes("application/xhtml") ||
      /^\s*(<!doctype html|<html[\s>])/i.test(res.buffer.subarray(0, 512).toString("utf8"));

    if (looksLikeHtml) {
      const html = res.buffer.toString("utf8");
      const title = extractBackgroundPageTitle(html);
      const candidates = extractBackgroundImageCandidates(html, parsed.toString());
      if (candidates.length === 0) {
        return { ok: false, error: "На странице не нашлось картинки-превью" };
      }

      let lastError = "Не удалось скачать картинку со страницы";
      for (const candidate of candidates.slice(0, 3)) {
        try {
          const nested = await importBackgroundFromUrlInner(new URL(candidate), depth + 1);
          if (nested.ok) {
            if (title) nested.name = title;
            return nested;
          }
          lastError = nested.error || lastError;
        } catch (error) {
          lastError = error && error.message ? error.message : lastError;
        }
      }
      return { ok: false, error: lastError };
    }

    const mime = detectBackgroundImageMime(res.buffer, res.contentType, parsed.toString());
    if (!mime) {
      return { ok: false, error: "По ссылке не изображение и не страница с превью" };
    }

    let name = "Фон по ссылке";
    try {
      const base = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() || "");
      if (base) name = base.slice(0, 70);
    } catch {
      // оставляем имя по умолчанию
    }

    return {
      ok: true,
      name,
      mimeType: mime,
      dataUrl: `data:${mime};base64,${res.buffer.toString("base64")}`,
      sourceUrl: parsed.toString(),
      bytes: res.buffer.length,
    };
  }

  electron.ipcMain.handle("yandexMusicMod.importBackgroundFromUrl", async (_ev, rawUrl) => {
    try {
      const parsed = parseBackgroundLink(rawUrl);
      if (!parsed) return { ok: false, error: "Нужна корректная http(s)-ссылка" };
      const result = await importBackgroundFromUrlInner(parsed, 0);
      return result;
    } catch (error) {
      const message = error && error.message ? String(error.message) : "Не удалось загрузить фон";
      if (/maxContentLength|maxBodyLength|too large/i.test(message)) {
        return { ok: false, error: "Файл больше 25 МБ" };
      }
      return { ok: false, error: message };
    }
  });


// Функция для расшифровки зашифрованного трека
async function decryptYandexAudio(encryptedData, secretKey) {
  const hexToUint8Array = (hexString) => new Uint8Array(hexString.match(/.{1,2}/g).map((byte) => parseInt(byte, 16)));
  const cryptoKey = await crypto.subtle.importKey("raw", hexToUint8Array(secretKey), { name: "AES-CTR" }, false, [
    "encrypt",
    "decrypt",
  ]);

  let counter = new Uint8Array(16);
  return crypto.subtle.decrypt({ name: "AES-CTR", counter, length: 128 }, cryptoKey, encryptedData);
}

// Discord RPC (из-за того, что main.js не бандлится а просто добавляется в оригинальный index.js, все импорты приходится делать вручную. Строчка ниже просто заменится на содержимое файла src\mod\features\utils\discordRPC.js)
mod_require("discordRPC");

// Автообновление через GitHub Releases
(() => {
  try {
    const { autoUpdater } = require("electron-updater");
    const log = (...args) => console.log("[auto-update]", ...args);

    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.setFeedURL({
      provider: "github",
      owner: "George5556",
      repo: "MASTER_Yandex",
    });

    autoUpdater.on("error", (error) => log("error", error?.message || error));
    autoUpdater.on("update-available", (info) => log("available", info.version));
    autoUpdater.on("update-not-available", () => log("up to date"));
    autoUpdater.on("update-downloaded", (info) => {
      log("downloaded", info.version);
      setTimeout(() => autoUpdater.quitAndInstall(true, true), 5000);
    });

    const check = () => autoUpdater.checkForUpdates().catch((error) => log("check failed", error?.message || error));
    setTimeout(check, 15000);
    setInterval(check, 6 * 60 * 60 * 1000);
  } catch (error) {
    console.log("[auto-update] disabled", error?.message || error);
  }
})();
