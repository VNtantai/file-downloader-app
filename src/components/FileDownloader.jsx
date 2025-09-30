import React, { useState } from "react";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";

export default function FileDownloader() {
  const [url, setUrl] = useState("");
  const [files, setFiles] = useState([]);
  const [progressMap, setProgressMap] = useState({});

  const isNative = Capacitor.isNativePlatform();

  const inferName = (u) => {
    try {
      const p = new URL(u);
      const seg = p.pathname.split("/");
      return seg.pop() || `file_${Date.now()}`;
    } catch {
      return `file_${Date.now()}`;
    }
  };

  async function downloadFile() {
    if (!url) return alert("Vui lòng nhập URL");
    const filename = inferName(url);

    try {
      if (!isNative) {
        await Browser.open({ url });
        return;
      }

      setProgressMap((s) => ({ ...s, [filename]: 5 }));

      const res = await fetch(url);
      if (!res.ok) throw new Error(`Fetch thất bại: ${res.status}`);

      const reader = res.body.getReader();
      const contentLength = res.headers.get("Content-Length");
      const total = contentLength ? Number(contentLength) : null;
      let received = 0;
      const chunks = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        received += value.length;
        if (total) {
          setProgressMap((s) => ({ ...s, [filename]: Math.round((received / total) * 100) }));
        } else {
          setProgressMap((s) => ({ ...s, [filename]: Math.min(95, (s[filename] || 0) + 8) }));
        }
      }

      let len = 0;
      for (const c of chunks) len += c.length;
      const merged = new Uint8Array(len);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.length;
      }

      const toBase64 = (buffer) => {
        let binary = "";
        const bytes = new Uint8Array(buffer);
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return btoa(binary);
      };

      const base64 = toBase64(merged.buffer);

      await Filesystem.writeFile({
        path: filename,
        data: base64,
        directory: Directory.Documents,
      });

      setFiles((s) => [filename, ...s]);
      setProgressMap((s) => ({ ...s, [filename]: 100 }));
      setTimeout(() => setProgressMap((s) => { const c = { ...s }; delete c[filename]; return c; }), 1200);
      setUrl("");
      alert("Tải xuống thành công ✅");
    } catch (err) {
      console.error(err);
      alert("Tải thất bại: " + (err.message || err));
      setProgressMap((s) => { const c = { ...s }; delete c[filename]; return c; });
    }
  }

  async function openFile(name) {
    try {
      if (isNative) {
        const uri = await Filesystem.getUri({ path: name, directory: Directory.Documents });
        await Browser.open({ url: uri.uri });
      } else {
        alert("Trên web: sẽ mở URL gốc trong tab mới.");
      }
    } catch (err) {
      alert("Mở file thất bại: " + (err.message || err));
    }
  }

  async function removeFile(name) {
    if (!isNative) {
      alert("Trên web không có tệp cục bộ để xóa.");
      return;
    }
    if (!confirm(`Xóa ${name} ?`)) return;
    try {
      await Filesystem.deleteFile({ path: name, directory: Directory.Documents });
      setFiles((s) => s.filter((x) => x !== name));
    } catch (err) {
      alert("Xóa thất bại: " + (err.message || err));
    }
  }

  return (
    <div className="downloader">
      <div className="input-row">
        <input
          className="url-input"
          placeholder="Nhập URL file PDF/JPG"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button className="btn" onClick={downloadFile}>Tải</button>
      </div>

      <div className="section">
        <h3 className="section-title">Tiến trình tải</h3>
        <div>
          {Object.keys(progressMap).length === 0 && <p className="muted">Không có tải đang chạy.</p>}
          {Object.entries(progressMap).map(([name, pct]) => (
            <div key={name} className="progress-item">
              <div className="progress-meta">
                <div className="fname" title={name}>{name}</div>
                <div className="pct">{pct}%</div>
              </div>
              <div className="progress">
                <div className="progress-bar" style={{ width: `${pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="section">
        <h3 className="section-title">Danh sách file đã tải</h3>
        {files.length === 0 ? (
          <p className="muted">Chưa có file nào.</p>
        ) : (
          <div className="file-list">
            {files.map((f) => (
              <div key={f} className="file-item">
                <span className="file-name" title={f}>{f}</span>
                <div className="file-actions">
                  <button className="action" onClick={() => openFile(f)}>Mở</button>
                  <button className="action danger" onClick={() => removeFile(f)}>Xóa</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
