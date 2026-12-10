# 講看看 — 台語語音輸入研究室

Static browser experiment. No paid API, API key, speech upload or inference server.
Default: Taiwanese speech → Tâi-lô romanization (not Han characters).
Fallback: original Mandarin Whisper tiny device benchmark.

## Model and engine
- Source: https://huggingface.co/linshoufan/linshoufanfork-whisper-small-nan-tw-pinyin
- INT8 export: https://huggingface.co/OpenVoiceOS/whisper-small-nan-tw-pinyin-onnx
- Revision: `2c70344b81e8e0ef3f20a8fcc556e399bd5e6e16`
- Approximate download: 247 MB; peak memory is higher.
- ONNX Runtime Web 1.23.2, WASM single-threaded.
- Transformers.js 3.8.1 standard 80-bin Whisper feature processor.
- Two encoder ConvInteger operators adapted to Cast/Sub/Conv for WASM;
  unchanged quantized weights are downloaded from the source. Floating-point
  accumulation may introduce small differences. Rebuild with
  `python scripts/patch-encoder.py original-encoder.onnx docs/models/encoder-wasm.onnx`.
- Merged decoder: 12 layers, 12 attention heads, 64 dimensions per head;
  autoregressive greedy decoding and key/value cache, 96-token cap.
- Upstream model reports WER 68.5703 on its evaluation set. Experimental;
  no claim of general conversational accuracy or iPhone compatibility yet.

## Privacy and caching
Recordings and transcripts remain in page memory. No telemetry is sent by this code.
Model assets use Hugging Face and code dependencies use jsDelivr. Cache Storage
retains model assets when browser quota permits; offline operation is not guaranteed.
Cancelling terminates the Worker. Recordings stop after 15 seconds or page hiding.
The app checks near-silence before inference; hallucination remains possible.

## Sample audio
`docs/sample.wav`: unmodified row 2 (一刀兩斷, it-to-lióng-tuān) of
https://huggingface.co/datasets/sarahwei/Taiwanese-Minnan-Sutiau
Curated by Chieh Hui Wei; source Taiwan Ministry of Education Sutian.
Dataset declares CC BY-NC-SA 4.0. This sample is for noncommercial research/test use.
License: https://creativecommons.org/licenses/by-nc-sa/4.0/
Reference text is displayed in the UI and never supplied to the model.

## Validation
- JavaScript syntax checks for app.js, worker.js and taigi-engine.js.
- Original Mandarin flow confirmed by user's iPhone: 4.1 sec → 1.7 sec,
  3.6 sec → 1.5 sec, user confirmed correct text.
- Taiwanese device timings and accuracy require separate validation.

### Taiwanese browser smoke test (2026-11-09)
Cloud Chrome loaded the adapted INT8 encoder and merged decoder successfully.
Sample 一刀兩斷 produced `it-tō-lióng-tuân` in 14.0 seconds.
Reference: `it-to-lióng-tuān`. Two tone marks differ; this is a successful
execution test, not an accuracy pass. No reference text was provided to inference.
Real iPhone Taiwanese inference remains unverified.

## Version 03 — Han-character candidates

- Bundled unchanged `uni/詞目總檔.csv` from g0v/moedict-data-twblg,
  revision `4626bfcfccd6087496d14aac702b5e8a6a82e974`.
- Attribution: Taiwan Ministry of Education, CSV preparation by Audrey Tang/g0v.
  Original dictionary license CC BY-ND 3.0 Taiwan; formatting rights CC0.
  Original source README and attribution links ship with the page.
- Index of 26,858 reading entries is built in browser memory. No server calls
  for transcription lookup and no additional AI model.
- Dynamic-programming segmentation prioritizes exact tone matches and longer
  dictionary words; toneless candidates are explicitly marked. No semantic ranking.
- No automatic candidate selection. Explicit individual selection or bulk first-choice
  application produces a draft. Unmatched/unselected segments remain in romanization.
- Punctuation is retained; syllable distinctions such as `lí` versus `li̍t` remain.
- Editing the transcript clears stale candidates/draft; async dictionary responses
  cannot overwrite a newer transcript. Dictionary failure does not stop ASR.
- Candidates yield Taiwanese written words, not a Mandarin translation.
- Tests: `node tests/hanzi.test.mjs` plus syntax checks.
- Browser QA: example `Kin-á-li̍t beh tsia̍h siánn?` displayed candidates;
  explicit bulk selection produced `今仔日欲食啥?`. Editing the transcript cleared
  old candidates and draft. Existing ASR models were not changed.

## Version 04 — explicit selection and timing diagnostics
Removed bulk first-candidate application after user reported 女號食疤每.
A small explicit everyday-word preference adjusts presentation order; it is not
corpus frequency or semantic inference. All selections remain blank until chosen.
Tone-mismatching candidates remain labeled. No fuzzy syllable substitution:
muí is not forced to 未. Added regression checks for the reported transcript.
ASR computation is unchanged; timings now separate preprocessing, encoder,
decoder and token count. No speedup claimed. iPhone timing verification pending.
