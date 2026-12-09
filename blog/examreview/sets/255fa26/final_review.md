---
title: EET 255 Final Exam Review
default_timer: 30
---

Instructor notes (not shown to students).

- Numeric answers are stored in base units with SI prefixes (e.g. 25.4u with
  units m).  Tell students to type a prefix: "25.4u" or "25.4um", not "25.4".
- Exam-adjacent questions use the same skill as an exam question with
  different numbers or the opposite case.  Course-only questions are lab
  material that is not on the final, so the set doesn't map the exam.
- Practical-related questions (measuring delta-T, the 45 deg method, LC
  resonance) are deliberately included.
- TODO: circuit diagrams and images go in img/.

## Q: Engineering notation (micrometer reading)
type: single
timer: 30
topic: Notation

A micrometer measures a shim as $0.0635\ mm$.

Which is the same value in proper engineering notation?

- [ ] $6.35\ \mu m$
- [x] $63.5\ \mu m$
- [ ] $635\ \mu m$
- [ ] $63.5\ nm$

## Q: Micrometer repeatability
type: single
topic: Statistics

Two micrometers each measure the same part five times.

| Micrometer | Readings (in) |
|---|---|
| A | 0.025, 0.025, 0.026, 0.024, 0.025 |
| B | 0.020, 0.030, 0.025, 0.023, 0.027 |

Both sets have a mean of 0.025 in and a median of 0.025 in.

Which micrometer has the smaller standard deviation?

- [x] A
- [ ] B
- [ ] Neither; same mean and median means same standard deviation
- [ ] Can't tell without calculating it

## Q: Outliers
type: single
topic: Statistics

Which statistic is pulled the most by a single outlier?

- [x] Mean
- [ ] Median
- [ ] Mode
- [ ] Number of readings

## Q: Loading effect
type: single
timer: 30
topic: Loading

What is the loading effect?

- [ ] The DMM's battery adds a small voltage to the circuit
- [x] The DMM's internal resistance becomes part of the circuit and changes it
- [ ] The DMM's readings drift as it warms up
- [ ] The DMM can't display values that are too large for its range

## Q: Inductor energy storage
type: tf
answer: false
timer: 30
topic: L and C

True or false: An inductor stores energy in an electric field.

## Q: Inductive reactance vs. frequency
type: single
timer: 30
topic: Reactance

$$X_L = 2\pi f L$$

As frequency increases, what happens to an inductor's reactance?

- [x] Increases
- [ ] Decreases
- [ ] Stays the same
- [ ] Drops to zero

## Q: Capacitive reactance
type: single
timer: 60
topic: Reactance

$$X_C = \frac{1}{2\pi f C}$$

What is $X_C$ for a $0.1\ \mu F$ capacitor at $2\ kHz$?

- [x] $796\ \Omega$
- [ ] $5\ k\Omega$
- [ ] $796\ k\Omega$
- [ ] $314\ \mu\Omega$

## Q: Complex impedance
type: single
topic: Impedance

A series circuit has $R = 6\ \Omega$ and an inductor with $X_L = 8\ \Omega$.

How do you write its impedance $Z$ with real and imaginary parts?

- [x] $6 + j8\ \Omega$
- [ ] $8 + j6\ \Omega$
- [ ] $14\ \Omega$
- [ ] $j14\ \Omega$

## Q: Magnitude on the complex plane
type: single
topic: Impedance

The impedance from the last question, $Z = 6 + j8\ \Omega$, plotted on the complex plane:

![](img/z_plane.svg)

Which one is $|Z|$?

- [ ]
- [x]
- [ ]
- [ ]

## Q: DMM accuracy range
type: single
timer: 60
topic: DMM

A DMM displays $12.0\ V$.  Its accuracy is $\pm(10\% + 3\text{ digits})$.

What is the **upper** limit of the accuracy range?

- [ ] $12.3\ V$
- [ ] $13.2\ V$
- [ ] $13.23\ V$
- [x] $13.5\ V$

## Q: Measuring resistance
type: single
topic: DMM

Why must a circuit be powered off when you measure resistance with a DMM?

- [x] The meter supplies its own test current, and the circuit's source would corrupt the reading
- [ ] The DMM fuse blows on any live circuit
- [ ] Resistance changes when current flows
- [ ] The DMM can only measure resistance at DC

## Q: Voltmeter loading
type: numeric
answer: 4.762
tolerance: 1%
units: V
timer: 150
topic: Loading

A $10\ V$ source drives two $1\ M\Omega$ resistors in series.  A DMM with $10\ M\Omega$ input resistance measures the voltage across the bottom resistor.

What does it read?

## Q: Real ammeter reading
type: single
timer: 120
topic: Loading

A $1\ V$ source drives a $95\ \Omega$ resistor.  An ammeter with $10\ \Omega$ internal resistance measures the current.

What does it read?

- [x] $9.52\ mA$
- [ ] $10.5\ mA$
- [ ] $11.8\ mA$
- [ ] $111\ mA$

## Q: Probe compensation
type: tf
answer: false
topic: Probes

A probe on the scope's square-wave calibration output shows this rising edge.

![](img/edge_plain.svg)

True or false: This probe is properly compensated.

## Q: Square wave rising edge
type: single
topic: Probes

The same rising edge.

![](img/edge_overshoot.svg)

What is the marked part called?

- [x] Overshoot
- [ ] Ringing
- [ ] Ripple
- [ ] Harmonic
- [ ] Rise time
- [ ] Offset

## Q: AC/DC converter output
type: single
topic: AC coupling

An AC/DC converter turns the wall outlet's AC into $12\ V$ DC.  Its output on the scope:

![](img/ripple.svg)

What is the marked variation called?

- [ ] Overshoot
- [ ] Ringing
- [x] Ripple
- [ ] Harmonic
- [ ] Rise time
- [ ] Offset

## Q: Reducing ripple
type: single
topic: AC coupling

![](img/ripple.svg)

How can you reduce the ripple voltage in this AC/DC converter?

- [x] Increase the capacitance
- [x] Increase the load resistance
- [x] Increase the input frequency
- [x] Use a full-bridge rectifier

## Q: AC coupling and AC signals
type: tf
answer: false
timer: 30
topic: AC coupling

True or false: You need AC coupling to see any AC signal on an oscilloscope.

## Q: AC coupling circuit
type: single
timer: 60
topic: AC coupling

Each circuit is an oscilloscope input channel, modeled as in lab 8.

![](img/coupling.svg)

Which one is AC coupling?

- [ ]
- [ ]
- [x]
- [ ]

## Q: Measuring ΔT
type: single
topic: Phase

You're measuring a circuit's phase response: the input sine wave and the smaller output.

![](img/delta_t.svg)

Which distance is $\Delta T$?

- [ ]
- [ ]
- [x]
- [ ]

## Q: Inductance by the 45° method
type: single
timer: 60
topic: RL

You have an inductor, but you don't know its inductance $L$.  You have a function generator, a scope and a known resistor $R$.

How can you measure $L$ with the 45° method?

- [ ] Put $R$ in parallel with the inductor.  Tune the frequency until $V_R$ is 45° from $V_s$.  Then $X_L = R$
- [x] Put $R$ in series with the inductor.  Tune the frequency until $V_R$ is 45° from $V_s$.  Then $X_L = R$
- [ ] Put $R$ in series with the inductor.  Tune the frequency until $V_R$ is 45° from $V_s$.  Then $L = R$
- [ ] Put $R$ in series with the inductor.  Tune the amplitude until $V_R$ is 45° from $V_s$.  Then $X_L = R$

## Q: LC tank resonance
type: single
timer: 90
topic: Resonance

A resistor in series with a parallel LC tank circuit:

![](img/rlc_tank.svg)

$$f_0 = \frac{1}{2\pi\sqrt{LC}}$$

What is the resonant frequency $f_0$?

- [ ] $157\ \mu Hz$
- [x] $1.59\ kHz$
- [ ] $10\ kHz$
- [ ] $15.9\ MHz$

## Q: Filter type: RC
type: single
topic: Filters

An RC circuit, with the output taken across $C$.

![](img/filter_rc.svg)

What kind of filter is this?

- [x] Lowpass
- [ ] Highpass
- [ ] Bandpass
- [ ] Bandstop

## Q: Filter type: RL
type: single
topic: Filters

An RL circuit, with the output taken across $L$.

![](img/filter_rl.svg)

What kind of filter is this?

- [ ] Lowpass
- [x] Highpass
- [ ] Bandpass
- [ ] Bandstop

## Q: Filter type: LC tank
type: single
topic: Filters

The tank circuit from before, with the output taken across the tank.

![](img/filter_tank.svg)

What kind of filter is this?

- [ ] Lowpass
- [ ] Highpass
- [x] Bandpass
- [ ] Bandstop

## Q: Bandpass profile
type: single
topic: Filters

Four filters' gain vs. frequency:

![](img/filter_profiles.svg)

Which one is a bandpass filter?

- [ ]
- [ ]
- [ ]
- [x]

## Q: Gain in dB
type: numeric
answer: -13.98
tolerance: 0.1
units: dB
timer: 90
topic: dB

A filter's input is $5\ V_{pp}$ and its output is $1\ V_{pp}$.

$$\text{Gain (dB)} = 20 \log_{10}\left(\frac{V_{out}}{V_{in}}\right)$$

What is the gain in dB?

## Q: The −3 dB point
type: single
topic: dB

At a filter's −3 dB point, the output <u>power</u> is what fraction of the maximum?

- [ ] 0.707
- [x] 1/2
- [ ] 1/4
- [ ] 0.9

## Q: What FFT stands for
type: single
timer: 30
topic: FFT

What does FFT stand for?

- [x] Fast Fourier Transform
- [ ] Fast Frequency Transform
- [ ] Frequency Filter Test
- [ ] Fourier Function Table

## Q: FFT of basic waveforms
type: single
timer: 30
topic: FFT

Which waveform shows only one peak on the FFT?

- [x] Sine
- [ ] Square
- [ ] Triangle
- [ ] Sawtooth

## Q: Square wave spectrum
type: single
topic: FFT

Four signals' spectra (amplitude vs. frequency):

![](img/square_spectrum.svg)

Which one looks most like a square wave?

- [ ]
- [x]
- [ ]
- [ ]

## Q: Thermocouple table
type: single
timer: 60
topic: Temperature

A Type K thermocouple reads $8.500\ mV$. The cold junction is at room
temperature, 20 °C.  Its lookup table gives the temperature offset from the
cold junction for different voltage readings.

| Temp. offset | Voltage |
|---|---|
| 200 °C | 8.138 mV |
| 205 °C | 8.338 mV |
| 210 °C | 8.539 mV |
| 215 °C | 8.739 mV |

About what temperature is the thermocouple at?

- [ ] 186 °C
- [ ] 189 °C
- [ ] 206 °C
- [ ] 209 °C
- [ ] 226 °C
- [x] 229 °C

## Q: Thermocouple calibration
type: single
timer: 60
topic: Temperature

A thermocouple's cold junction is at room temperature, 20 °C.  To calibrate it, it is held on two reference targets.

| Target | Reading |
|---|---|
| 0 °C | −1.0 mV |
| 100 °C | 4.0 mV |

$$T = T_1 + (V - V_1)\times\frac{T_2 - T_1}{V_2 - V_1}$$

Assume it is linear.  What temperature is the thermocouple at when it reads $1.5\ mV$?

- [ ] 10 °C
- [ ] 30 °C
- [x] 50 °C
- [ ] 70 °C

## Q: RTD vs. temperature
type: single
timer: 30
topic: Temperature

An RTD follows

$$T = \frac{R - R_0}{\alpha\,R_0}$$

where $R_0$ is the resistance at 0 °C and $\alpha$ is positive.

As temperature increases, what happens to an RTD's resistance?

- [x] Increases
- [ ] Decreases
- [ ] Stays the same
- [ ] Drops to zero

## Q: Four-wire measurement
type: single
topic: Resistance

What error does a four-wire resistance measurement remove?

- [x] Test lead resistance
- [ ] Meter input impedance
- [ ] Noise pickup on the leads
- [ ] Thermocouple (junction) voltages

## Q: Calibration
type: single
topic: Calibration

Calibration compares an instrument against what?

- [ ] The same instrument a day later
- [x] An agreed upon standard
- [ ] The manufacturer's datasheet
- [ ] A second instrument of the same model

## Q: Sensitive readings
type: single
timer: 30
topic: Noise

You make a very sensitive voltage measurement, and the last digits keep changing up and down a little at random.

What is the reason for the changing digits?

- [ ] Ripple
- [ ] Ringing
- [x] Thermal noise
- [ ] Components getting hot
