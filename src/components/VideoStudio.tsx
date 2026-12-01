import React, { useState } from 'react';
import { Clapperboard, Sparkles, Loader2, Download, Copy, AlertCircle, CheckCircle2, Settings2, Video } from 'lucide-react';

type ApiEnvelope<T> = { status?: number; message?: string; data: T };
type TaskData = { task_id: string; state?: number; progress?: number; videos?: string[]; combined_videos?: string[]; error?: string; failed_stage?: string };

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export const VideoStudio: React.FC = () => {
  const [apiUrl, setApiUrl] = useState('http://127.0.0.1:8080');
  const [apiKey, setApiKey] = useState('');
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState('English');
  const [paragraphs, setParagraphs] = useState(2);
  const [script, setScript] = useState('');
  const [task, setTask] = useState<TaskData | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [socialCaption, setSocialCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState('');
  const [error, setError] = useState('');

  const baseUrl = apiUrl.trim().replace(/\/+$/, '');

  const apiFetch = async <T,>(path: string, init: RequestInit = {}): Promise<ApiEnvelope<T>> => {
    const response = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(apiKey.trim() ? { 'x-api-key': apiKey.trim() } : {}),
        ...(init.headers || {}),
      },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.status >= 400) {
      throw new Error(payload.message || payload.detail || `MoneyPrinterTurbo returned HTTP ${response.status}`);
    }
    return payload as ApiEnvelope<T>;
  };

  const generate = async () => {
    if (!topic.trim()) {
      setError('Enter a topic or product idea first.');
      return;
    }
    if (!apiUrl.trim()) {
      setError('Enter the address of your local MoneyPrinterTurbo API.');
      return;
    }

    setBusy(true);
    setError('');
    setTask(null);
    setVideoUrl('');
    setSocialCaption('');
    try {
      setStage('Writing your Reel script…');
      const scriptResponse = await apiFetch<{ video_script: string }>('/api/v1/scripts', {
        method: 'POST',
        body: JSON.stringify({
          video_subject: topic.trim(),
          video_language: language,
          paragraph_number: paragraphs,
        }),
      });
      const generatedScript = scriptResponse.data.video_script;
      setScript(generatedScript);

      setStage('Submitting your video to MoneyPrinterTurbo…');
      const createResponse = await apiFetch<TaskData>('/api/v1/videos', {
        method: 'POST',
        body: JSON.stringify({
          video_subject: topic.trim(),
          video_script: generatedScript,
          video_language: language,
          video_aspect: 'portrait',
          video_count: 1,
          video_clip_duration: 5,
          video_source: 'pexels',
          subtitle_enabled: true,
          paragraph_number: paragraphs,
          voice_name: language === 'Hindi' ? 'hi-IN-SwaraNeural' : language === 'Gujarati' ? 'gu-IN-DhwaniNeural' : 'en-US-AriaNeural',
        }),
      });
      const taskId = createResponse.data.task_id;
      setTask({ task_id: taskId, progress: 0 });

      for (let attempt = 0; attempt < 180; attempt += 1) {
        await wait(10000);
        setStage('Creating your Reel… this can take several minutes.');
        const statusResponse = await apiFetch<TaskData>(`/api/v1/tasks/${encodeURIComponent(taskId)}`);
        const current = statusResponse.data;
        setTask(current);
        const result = current.combined_videos?.[0] || current.videos?.[0];
        if (result) {
          const resolved = result.startsWith('http') ? result : `${baseUrl}${result.startsWith('/') ? '' : '/'}${result}`;
          const artifactResponse = await fetch(resolved, { headers: apiKey.trim() ? { 'x-api-key': apiKey.trim() } : {} });
          if (!artifactResponse.ok) throw new Error('Video was generated, but downloading it failed. Check the API key and CORS settings.');
          const artifactBlob = await artifactResponse.blob();
          setVideoUrl(URL.createObjectURL(artifactBlob));
          setStage('Your Instagram Reel is ready.');
          try {
            const meta = await apiFetch<{ title: string; caption: string; hashtags: string[] }>('/api/v1/social-metadata', {
              method: 'POST',
              body: JSON.stringify({
                video_subject: topic.trim(),
                video_script: generatedScript,
                language,
                platform: 'instagram',
              }),
            });
            setSocialCaption([meta.data.caption, meta.data.hashtags.join(' ')].filter(Boolean).join('\n\n'));
          } catch {
            // Video generation is successful even if optional caption generation fails.
          }
          return;
        }
        if (current.error || (typeof current.state === 'number' && current.state < 0)) {
          throw new Error(current.error || `Video generation failed during ${current.failed_stage || 'processing'}.`);
        }
      }
      throw new Error('This task is taking longer than expected. Check its status in MoneyPrinterTurbo at /docs.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while creating the Reel.');
      setStage('');
    } finally {
      setBusy(false);
    }
  };

  const copyText = async (value: string) => {
    try { await navigator.clipboard.writeText(value); } catch { setError('Clipboard access was blocked by your browser.'); }
  };

  return (
    <section id="video-studio" className="py-20 px-4 sm:px-6 bg-[#D7FF00] border-y-4 border-[#202020]">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#202020] text-[#D7FF00] rounded-full text-[11px] font-black uppercase tracking-[0.18em] mb-4"><Sparkles className="w-3.5 h-3.5" /> PrintStuff Creator Lab</div>
            <h2 className="font-display text-4xl sm:text-5xl font-black tracking-tight text-[#202020]">Make your next <span className="text-[#F01875]">Reel.</span></h2>
            <p className="mt-3 text-sm sm:text-base font-semibold text-[#4A4640] max-w-2xl">Turn a product idea into a vertical Instagram video with your local MoneyPrinterTurbo engine.</p>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#202020]"><Clapperboard className="w-5 h-5" /> 9:16 vertical video</div>
        </div>

        <div className="grid lg:grid-cols-[1fr_0.9fr] gap-6">
          <div className="bg-[#FFF9ED] border-[3px] border-[#202020] rounded-2xl p-5 sm:p-7 shadow-[7px_7px_0_#F01875]">
            <div className="flex items-center gap-2 mb-5"><Video className="w-5 h-5" /><h3 className="font-display text-xl font-black">Reel brief</h3></div>
            <label className="block text-xs font-black uppercase tracking-wider mb-2">What should the Reel be about?</label>
            <textarea value={topic} onChange={(e) => setTopic(e.target.value)} rows={3} maxLength={500} placeholder="Example: Show off our custom printed oversized T-shirts…" className="w-full resize-y rounded-xl border-2 border-[#202020] bg-white p-3 text-sm font-semibold outline-none focus:ring-2 focus:ring-[#08B9E8]" />
            <div className="grid sm:grid-cols-2 gap-4 mt-4">
              <div><label className="block text-xs font-black uppercase tracking-wider mb-2">Script language</label><select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full rounded-xl border-2 border-[#202020] bg-white p-3 text-sm font-bold"><option>English</option><option>Hindi</option><option>Gujarati</option></select></div>
              <div><label className="block text-xs font-black uppercase tracking-wider mb-2">Script length</label><select value={paragraphs} onChange={(e) => setParagraphs(Number(e.target.value))} className="w-full rounded-xl border-2 border-[#202020] bg-white p-3 text-sm font-bold"><option value={1}>Short</option><option value={2}>Medium</option><option value={3}>Detailed</option></select></div>
            </div>
            <details className="mt-5 group">
              <summary className="cursor-pointer list-none flex items-center gap-2 text-xs font-black uppercase tracking-wider"><Settings2 className="w-4 h-4" /> Local engine connection <span className="text-[#F01875]">· required</span></summary>
              <div className="mt-4 space-y-3 p-4 rounded-xl border-2 border-dashed border-[#202020]/40">
                <div><label className="block text-xs font-bold mb-1">MoneyPrinterTurbo API URL</label><input value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} placeholder="http://127.0.0.1:8080" className="w-full rounded-lg border-2 border-[#202020] bg-white p-2.5 text-sm" /></div>
                <div><label className="block text-xs font-bold mb-1">API key (if enabled in config.toml)</label><input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} autoComplete="off" placeholder="Enter local API key" className="w-full rounded-lg border-2 border-[#202020] bg-white p-2.5 text-sm" /></div>
                <p className="text-[11px] leading-relaxed text-[#625D54]">The key is held only in this page's memory and is not saved by PrintStuff. Use this creator from your own trusted computer only. Your local API must allow this website's exact origin in its CORS settings.</p>
              </div>
            </details>
            <button onClick={generate} disabled={busy} className="mt-6 w-full flex items-center justify-center gap-2 rounded-xl border-[3px] border-[#202020] bg-[#F01875] px-5 py-4 text-sm font-black text-white shadow-[4px_4px_0_#202020] transition-transform hover:-translate-y-0.5 disabled:opacity-60 disabled:cursor-not-allowed">{busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}{busy ? 'Creating your Reel…' : 'Generate Instagram Reel'}</button>
            {stage && <p className="mt-4 flex items-center gap-2 text-xs font-bold text-[#202020]"><Loader2 className={busy ? 'w-4 h-4 animate-spin' : 'w-4 h-4'} />{stage}{task?.progress !== undefined && busy ? ` · ${task.progress}%` : ''}</p>}
            {error && <p role="alert" className="mt-4 flex items-start gap-2 text-xs font-bold text-red-700"><AlertCircle className="w-4 h-4 shrink-0" />{error}</p>}
          </div>

          <div className="bg-[#202020] text-[#FFF9ED] border-[3px] border-[#202020] rounded-2xl p-5 sm:p-7 shadow-[7px_7px_0_#08B9E8]">
            <h3 className="font-display text-xl font-black mb-5">Your Reel preview</h3>
            {videoUrl ? <div className="space-y-4"><video src={videoUrl} controls playsInline className="w-full max-h-[520px] rounded-xl bg-black aspect-[9/16] object-contain" /><a href={videoUrl} download className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#D7FF00] px-4 py-3 text-sm font-black text-[#202020]"><Download className="w-4 h-4" /> Download MP4</a><div className="rounded-xl bg-white/10 p-4"><div className="flex items-center justify-between gap-3 mb-2"><span className="text-xs font-black uppercase tracking-wider">Instagram caption</span><button onClick={() => copyText(socialCaption)} className="text-xs font-bold flex items-center gap-1"><Copy className="w-3.5 h-3.5" /> Copy</button></div><p className="whitespace-pre-wrap text-xs text-white/80">{socialCaption || 'Caption not available. You can still use your generated video.'}</p></div><p className="flex items-center gap-2 text-xs font-bold text-[#D7FF00]"><CheckCircle2 className="w-4 h-4" /> Video generated successfully</p></div> : script ? <div className="space-y-3"><p className="text-[11px] font-black uppercase tracking-wider text-[#D7FF00]">Generated script</p><div className="max-h-72 overflow-auto rounded-xl bg-white/10 p-4 text-sm leading-relaxed whitespace-pre-wrap">{script}</div><button onClick={() => copyText(script)} className="flex items-center gap-2 rounded-lg border border-white/30 px-3 py-2 text-xs font-bold"><Copy className="w-3.5 h-3.5" /> Copy script</button>{task && <p className="text-xs text-white/60">Task ID: {task.task_id}</p>}</div> : <div className="min-h-[320px] flex flex-col items-center justify-center text-center text-white/50"><Clapperboard className="w-14 h-14 mb-4" /><p className="text-sm font-bold">Your generated video will appear here.</p><p className="mt-2 text-xs max-w-xs">Write a brief, connect your local engine and hit Generate.</p></div>}
          </div>
        </div>
      </div>
    </section>
  );
};
