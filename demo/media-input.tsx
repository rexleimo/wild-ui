import { useEffect, useRef, useState } from 'react';
import { Button, type ChatMedia } from '../src';

export interface LabFile { name: string; text?: string; media?: ChatMedia }
function dataUrl(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

// Encode microphone audio as mono PCM for providers accepting input_audio.
async function wav(blob: Blob) {
  const context = new AudioContext({ sampleRate: 16000 });
  try {
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    const samples = audio.getChannelData(0);
    const bytes = new DataView(new ArrayBuffer(44 + samples.length * 2));
    const tag = (offset: number, word: string) => [...word].forEach((c,i) => bytes.setUint8(offset+i,c.charCodeAt(0)));
    const int = (offset: number, value: number) => bytes.setUint32(offset,value,true);
    tag(0,'RIFF'); int(4,bytes.byteLength-8); tag(8,'WAVE'); tag(12,'fmt '); int(16,16);
    bytes.setUint16(20,1,true); bytes.setUint16(22,1,true);
    int(24,audio.sampleRate); int(28,audio.sampleRate*2); bytes.setUint16(32,2,true);
    bytes.setUint16(34,16,true); tag(36,'data'); int(40,samples.length*2);
    samples.forEach((s,i) => bytes.setInt16(44+i*2, Math.max(-1,Math.min(1,s))*32767,true));
    return (await dataUrl(new Blob([bytes], { type: 'audio/wav' }))).split(',')[1];
  } finally { await context.close(); }
}

export function MediaInput({ file, change, pending, setPending }: {
  file?: LabFile; change: (file?: LabFile) => void; pending: boolean; setPending: (pending: boolean) => void;
}) {
  const [error, report] = useState('');
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      recorder.current?.stream.getTracks().forEach(track => track.stop());
    };
  }, []);
  async function record() {
    report('');
    setPending(true);
    change();
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) { stream.getTracks().forEach(track => track.stop()); return; }
      const active = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      active.ondataavailable = e => chunks.push(e.data);
      active.onstop = async () => {
        clearTimeout(timer);
        active.stream.getTracks().forEach(track => track.stop());
        recorder.current = null;
        if (!mounted.current) return;
        setRecording(false);
        try {
          change({ name: '录音.wav', media: { type: 'audio', wav: await wav(new Blob(chunks)) } });
        } catch { report('录音无法解析，请重试。'); }
        finally { setPending(false); }
      };
      active.start();
      const timer = setTimeout(() => { if (active.state === 'recording') active.stop(); }, 30000);
      recorder.current = active;
      setRecording(true);
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      setPending(false);
      report('麦克风不可用，请检查浏览器权限。');
    }
  }
  return <>
    <div className="lab-actions">
      <label>图片或文本 · 2 MB 内<input type="file" disabled={pending} accept="image/png,image/jpeg,image/webp,.txt,.md,.json,.csv"
        onChange={async e => {
          const next = e.target.files?.[0];
          e.target.value = '';
          if (!next) return;
          report(''); change(); setPending(true);
          try {
            if (next.size > 2*1024*1024) throw Error();
            if (['image/png','image/jpeg','image/webp'].includes(next.type))
              change({ name: next.name, media: { type: 'image', url: await dataUrl(next) } });
            else if (/\.(txt|md|json|csv)$/i.test(next.name)) change({ name: next.name, text: await next.text() });
            else throw Error();
          } catch { report('请选择 2 MB 以内的 PNG、JPEG、WebP 或文本文件。'); }
          finally { setPending(false); }
        }}/></label>
      <Button variant="secondary" disabled={pending && !recording} onClick={() => {
        if (!recording) void record();
        else if (recorder.current?.state === 'recording') recorder.current.stop();
      }}>{recording ? '结束录音' : '录音 · 最长 30 秒'}</Button>
    </div>
    {file && <div className="lab-actions">
      {file.media?.type === 'image' && <img width="80" src={file.media.url} alt={file.name}/>}
      {file.media?.type === 'audio' && <audio controls src={'data:audio/wav;base64,' + file.media.wav}/>}
      {file.name}<Button size="sm" variant="quiet" onClick={() => change()}>移除</Button>
    </div>}
    {error && <small role="alert">{error}</small>}
  </>;
}
