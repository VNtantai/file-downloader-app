import React, { useState } from "react";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import "./App.css";

function App() {
  const [url, setUrl] = useState("");
  const [files, setFiles] = useState([]);
  const [progress, setProgress] = useState(0);

  const isNative = Capacitor.isNativePlatform();

  const downloadFile = async () => {
    if (!url) {
      alert("Vui lòng nhập URL file!");
      return;
    }

    try {
      if (!isNative) {
        await Browser.open({ url });
        return;
      }

      setProgress(10);

      const response = await fetch(url);
      if (!response.ok) throw new Error("Fetch thất bại!");

      const blob = await response.blob();
      setProgress(50);

      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64Data = reader.result.split(",")[1];

        const fileName = url.split("/").pop() || `file_${Date.now()}`;
        await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Documents,
        });

        setFiles([...files, fileName]);
        setProgress(100);
        alert("Tải thành công!");
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      console.error("Lỗi tải:", err);
      alert("Tải thất bại: " + err.message);
    }
  };

  const openFile = async (fileName) => {
    if (isNative) {
      const fileUri = await Filesystem.getUri({
        path: fileName,
        directory: Directory.Documents,
      });
      await Browser.open({ url: fileUri.uri });
    } else {
      await Browser.open({ url });
    }
  };

  const deleteFile = async (fileName) => {
    if (!isNative) {
      alert("Web không hỗ trợ xoá file cục bộ.");
      return;
    }

    try {
      await Filesystem.deleteFile({
        path: fileName,
        directory: Directory.Documents,
      });
      setFiles(files.filter((f) => f !== fileName));
    } catch (err) {
      alert("Không xoá được file: " + err.message);
    }
  };

  return (
    <div className="app">
      <h1>📂 File Downloader + Viewer</h1>
      <input
        type="text"
        placeholder="Nhập URL file (PDF/JPG/PNG...)"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />
      <button onClick={downloadFile}>Tải</button>

      {progress > 0 && (
        <p>Tiến trình tải: {progress === 100 ? "Hoàn tất ✅" : `${progress}%`}</p>
      )}

      <h2>Danh sách file đã tải</h2>
      {files.length === 0 && <p>Chưa có file nào.</p>}
      <ul>
        {files.map((file, index) => (
          <li key={index}>
            <span>{file}</span>
            <button onClick={() => openFile(file)}>Mở</button>
            <button onClick={() => deleteFile(file)}>Xoá</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;
