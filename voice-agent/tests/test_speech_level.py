import math
import os
import struct
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from speech_level import SpeechLevel  # noqa: E402


def pcm(samples):
    return struct.pack(f'<{len(samples)}h', *samples)


def normalize(data, chunk_size):
    level = SpeechLevel(24000)
    output = bytearray()
    for start in range(0, len(data), chunk_size):
        output.extend(level.push(data[start:start + chunk_size]))
    output.extend(level.push(b'', final=True))
    return bytes(output)


class SpeechLevelTest(unittest.TestCase):
    def test_marius_level_and_consonant_peaks(self):
        # Approximately -40 dBFS RMS, with isolated -19 dBFS peaks.
        samples = [round(454 * math.sin(2 * math.pi * 150 * i / 24000)) for i in range(24000)]
        samples[12000:12002] = [3677, -3677]
        data = pcm(samples)
        result = normalize(data, 573)
        self.assertEqual(result, normalize(data, len(data)))
        out = struct.unpack('<24000h', result)
        rms = math.sqrt(sum(x*x for x in out) / len(out))
        self.assertAlmostEqual(20 * math.log10(rms / 32768), -21, delta=0.5)
        self.assertLessEqual(max(map(abs, out)), 26028)

    def test_noise_and_incomplete_sample(self):
        data = pcm([0, -9, 11] * 1600)
        self.assertEqual(normalize(data + b'x', 7), data)

    def test_full_scale_after_quiet_passage(self):
        samples = [325, -325] * 720 + [-32768, 32767] * 511
        result = normalize(pcm(samples), 19)
        out = struct.unpack(f'<{len(samples)}h', result)
        self.assertLessEqual(max(map(abs, out)), 26028)
        self.assertLess(out[-2], 0)
        self.assertGreater(out[-1], 0)

    def test_first_frame_and_tail(self):
        level = SpeechLevel(16000)
        self.assertEqual(level.push(bytes(639)), b'')
        self.assertEqual(len(level.push(bytes(4))), 640)
        self.assertEqual(level.push(b'', final=True), bytes(2))
