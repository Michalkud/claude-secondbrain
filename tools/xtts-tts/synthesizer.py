"""XTTS-v2 model wrapper with MPS support and chunk concatenation."""

import os
import tempfile
import warnings

import torch
from pydub import AudioSegment

from chunker import chunk_text

warnings.filterwarnings("ignore", category=UserWarning)

# PyTorch 2.6+ defaults to weights_only=True for torch.load.
# XTTS-v2 checkpoints contain config objects that need to be unpickled.
# Patch torch.load to allow this (the model comes from a trusted source: Coqui/HuggingFace).
_original_torch_load = torch.load


def _patched_torch_load(*args, **kwargs):
    if "weights_only" not in kwargs:
        kwargs["weights_only"] = False
    return _original_torch_load(*args, **kwargs)


torch.load = _patched_torch_load

MODEL_NAME = "tts_models/multilingual/multi-dataset/xtts_v2"


class XTTSSynthesizer:
    """Wrapper around Coqui TTS XTTS-v2 for segment-based synthesis."""

    def __init__(self, device: str = "mps"):
        from TTS.api import TTS

        self.device = device
        print(f"[synth] Loading XTTS-v2 model on {device}...")
        self.tts = TTS(MODEL_NAME)
        try:
            self.tts.to(device)
            print(f"[synth] Model loaded on {device}")
        except Exception as e:
            if device != "cpu":
                print(f"[synth] WARNING: {device} failed ({e}), falling back to CPU")
                self.device = "cpu"
                self.tts.to("cpu")
                print("[synth] Model loaded on CPU")
            else:
                raise

    def synthesize_chunk(
        self,
        text: str,
        speaker_wav: str,
        language: str,
        output_path: str,
    ) -> str:
        """Synthesize a single text chunk to WAV.

        Returns:
            Path to the generated WAV file.
        """
        self.tts.tts_to_file(
            text=text,
            speaker_wav=speaker_wav,
            language=language,
            file_path=output_path,
        )
        return output_path

    def synthesize_segment(
        self,
        text: str,
        speaker_wav: str,
        language: str,
        output_path: str,
        max_chars: int = 350,
        crossfade_ms: int = 50,
    ) -> str:
        """Synthesize a full segment (paragraph) by chunking and concatenating.

        Args:
            text: Full segment text
            speaker_wav: Path to reference voice WAV
            language: Language code (e.g., 'cs' for Czech)
            output_path: Path for output WAV file
            max_chars: Max characters per chunk
            crossfade_ms: Crossfade duration between chunks in ms

        Returns:
            Path to the generated WAV file.
        """
        chunks = chunk_text(text, max_chars)

        if len(chunks) == 1:
            return self.synthesize_chunk(chunks[0], speaker_wav, language, output_path)

        # Generate each chunk to a temp file
        chunk_paths = []
        tmpdir = tempfile.mkdtemp(prefix="xtts-chunks-")

        try:
            for i, chunk in enumerate(chunks):
                chunk_path = os.path.join(tmpdir, f"chunk_{i:03d}.wav")
                self.synthesize_chunk(chunk, speaker_wav, language, chunk_path)
                chunk_paths.append(chunk_path)

            # Concatenate with crossfade
            combined = AudioSegment.from_wav(chunk_paths[0])
            for path in chunk_paths[1:]:
                next_seg = AudioSegment.from_wav(path)
                if crossfade_ms > 0 and len(combined) > crossfade_ms and len(next_seg) > crossfade_ms:
                    combined = combined.append(next_seg, crossfade=crossfade_ms)
                else:
                    combined = combined + next_seg

            combined.export(output_path, format="wav")
            return output_path

        finally:
            # Clean up chunk temp files
            for p in chunk_paths:
                if os.path.exists(p):
                    os.remove(p)
            if os.path.exists(tmpdir):
                os.rmdir(tmpdir)
