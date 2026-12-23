"""Optional rebuild: python3 audio/extract.py /directory/containing/both/recordings"""
from pathlib import Path
import os
import subprocess
import sys
import wave

import numpy as np
from scipy import signal
from scipy.ndimage import uniform_filter1d

RATE = 22050
OUT = Path(__file__).parent
# start and end in recording seconds, playback speed in percent, brightness cutoff.
# Each alternate uses another moment of the recording. Avoid speech and UI transitions.
cuts = {
    'down': [(1,10.586,10.741,93,1350),(1,16.678,16.88,89,1300)],
    'up': [(1,16.94,17.14,94,1200),(1,20.036,20.234,90,1150)],
    'shell': [(0,5.175,5.546,92,2350),(0,4.446,4.834,94,2460)],
    'snap': [(0,7.383,7.73,94,2400),(0,27.105,27.48,90,2250)],
    'crust': [(1,9.44,9.73,76,1400),(1,7.924,8.19,78,1460)],
    'flake': [(1,7.64,8.192,91,2250),(1,8.32,8.77,88,2130)],
    'peel': [(0,16.397,16.975,90,2070),(0,17.705,18.196,88,2030)],
    'nut': [(0,21.735,22.197,87,2290),(0,22.377,22.779,91,2350)],
    'bite': [(0,27.82,28.31,92,2010),(0,28.38,28.78,87,1970)],
    'carapace': [(0,22.94,23.397,82,2130),(0,27.102,27.69,83,2150)],
    'ice': [(1,21.451,21.993,95,2640),(1,14.39,14.93,98,2530)],
    'pearl': [(1,20.41,20.753,95,2080),(1,21.46,21.97,91,2030)],
    'pop': [(1,10.882,11.186,100,2000),(1,11.681,11.965,97,2050)],
    'puff': [(1,17.298,17.607,90,1720),(1,18.345,18.75,91,1640)],
    'citrus': [(1,13.843,14.343,96,2140),(1,15.019,15.601,99,2090)],
    'fruit': [(1,13.89,14.351,94,1950),(1,14.445,14.975,96,1990)],
    'squish': [(1,23.151,23.702,98,1900),(1,24.032,24.647,97,1900)],
    'mochi': [(1,25.662,26.236,84,1400),(1,24.145,24.632,84,1390)],
    'milk': [(1,23.267,23.691,87,1580),(1,15.244,15.589,85,1570)],
    'yolk': [(0,4.552,5.047,92,1640),(0,5.37,5.886,93,1650)],
    'cream': [(1,24.708,25.124,89,1570),(1,25.155,25.595,90,1550)],
    'bread': [(0,17.32,17.779,79,1320),(0,18.53,18.983,82,1360)],
    'crumb': [(1,8.48,8.855,85,1790),(1,9.035,9.421,84,1760)],
    'stretch': [(1,25.642,26.286,92,1530),(1,24.064,24.653,89,1530)],
    'juice': [(1,15.774,16.269,94,1730),(1,15.041,15.607,92,1730)],
    'honey': [(1,18.86,19.405,86,1530),(1,18.491,18.78,80,1480)],
    'tea': [(1,11.547,11.947,85,1450),(1,12.549,12.941,88,1460)],
    'fizz': [(0,9.063,9.403,79,2150),(0,29.327,29.946,89,2190)]
}
motion = set('yolk cream bread crumb stretch juice honey tea fizz'.split())

def decode(path):
    pcm = subprocess.check_output([os.getenv('FFMPEG','ffmpeg'), '-v','error',
        '-i',str(path),'-vn','-ac','1','-ar','44100','-f','f32le','-'])
    return np.frombuffer(pcm, '<f4').astype(float)

def filtered(x, freq, kind='lowpass'):
    return signal.sosfiltfilt(signal.butter(3, freq, kind, fs=RATE, output='sos'), x)

def shape(sources, name, params):
    source, start, end, speed, cutoff = params
    raw = sources[source][round(start*44100):round(end*44100)]
    x = signal.resample_poly(raw, 50, speed)
    x = filtered(x, 74, 'highpass')
    # Keep a little fine texture above the warm body of the sound.
    x = .39*filtered(x, .58*cutoff) + .47*filtered(x, cutoff) + .14*filtered(x, 4650)
    # Reduce the short bursts in the recording before matching perceived levels.
    loud = np.sqrt(np.maximum(0, uniform_filter1d(x*x, round(.038*RATE))))
    x /= (.37 + loud / loud.max())**.47
    attack = .046 if name in motion else .023 if name in ('up','crust','milk','mochi') else .012
    release = min(len(x)/RATE*.39, .105 if name in motion else .079)
    for part, seconds in [(x,attack),(x[::-1],release)]:
        n = round(seconds*RATE)
        part[:n] *= np.sin(np.linspace(0,np.pi/2,n))**2
    target = -22 if name in ('pop','milk','squish','mochi') else -23
    if name in ('nut','carapace','snap','ice','flake','shell'): target = -24
    x *= 10**(target/20) / np.sqrt(uniform_filter1d(x*x, round(.055*RATE)).max())
    x = .278*np.tanh(x/.278)
    return x

if __name__=='__main__':
    sources = [decode(Path(sys.argv[1])/f'{i}.mp4') for i in range(2)]
    for key, pair in cuts.items():
        for version, spec in enumerate(pair):
            x = shape(sources, key, spec)
            with wave.open(str(OUT/(key+('1' if version else '')+'.wav')), 'wb') as w:
                w.setparams((1,2,RATE,0,'NONE',''))
                w.writeframes(np.rint(x*32767).astype('<i2').tobytes())
