"""Level a single synthesized utterance, independent of HTTP packet boundaries."""
from array import array
from math import sqrt, tanh
import sys

_TARGET = 32768 * 10 ** (-21 / 20)
_CEILING = 32768 * 10 ** (-2 / 20)
_KNEE = _CEILING * 0.80
_HEADROOM = _CEILING - _KNEE
_NOISE = 32768 * 10 ** (-52 / 20)


def _limit(value: float) -> int:
    # Round off isolated consonant peaks without flattening an entire syllable.
    if abs(value) <= _KNEE:
        return round(value)
    magnitude = _KNEE + _HEADROOM * tanh((abs(value) - _KNEE) / _HEADROOM)
    return int(magnitude) if value > 0 else -int(magnitude)


class SpeechLevel:
    """PCM16 little-endian mono, with at most 20 ms of buffered audio."""

    def __init__(self, sample_rate: int):
        self._frame_bytes = 2 * max(1, sample_rate // 50)
        self._pending = bytearray()
        self._gain = 1.0
        self._power = None

    def push(self, data: bytes, *, final: bool = False) -> bytes:
        self._pending.extend(data)
        size = self._frame_bytes
        end = len(self._pending)
        end -= end % (2 if final else size)
        output = bytearray()
        for start in range(0, end, size):
            output.extend(self._level(self._pending[start:min(start + size, end)]))
        # An incomplete final sample cannot be decoded.
        del self._pending[:len(self._pending) if final else end]
        return bytes(output)

    def _level(self, frame: bytearray) -> bytes:
        samples = array('h', frame)
        if sys.byteorder != 'little':
            samples.byteswap()
        power = sum(x * x for x in samples) / len(samples)
        if power < _NOISE ** 2:
            self._gain = 1.0
            return bytes(frame)

        # Track louder passages quickly and recover slowly between syllables.
        if self._power is None:
            self._power = power
        else:
            weight = 0.65 if power > self._power else 0.10
            self._power += weight * (power - self._power)
        gain = min(10.0, _TARGET / sqrt(self._power))
        if gain < self._gain:
            # A sudden change of speaker level should settle in under 2 ms.
            ramp = max(1, len(samples) // 10)
        else:
            ramp = len(samples)
        step = (gain - self._gain) / ramp
        for i, sample in enumerate(samples):
            samples[i] = _limit(sample * (self._gain + step * (i + 1) if i < ramp else gain))
        self._gain = gain
        if sys.byteorder != 'little':
            samples.byteswap()
        return samples.tobytes()
