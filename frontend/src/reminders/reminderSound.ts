let audioContext: AudioContext | null = null

export function isSoundEnabled(): boolean {
  return localStorage.getItem('goalflow.reminderSound') === 'true'
}

export function setSoundEnabled(enabled: boolean) {
  localStorage.setItem('goalflow.reminderSound', String(enabled))
}

export async function unlockReminderSound() {
  if (!audioContext) {
    audioContext = new AudioContext()
  }

  if (audioContext.state === 'suspended') {
    await audioContext.resume()
  }
}

export async function playReminderSound() {
  if (!audioContext || audioContext.state !== 'running') return

  const start = audioContext.currentTime
  const frequencies = [523.25, 659.25, 783.99]

  frequencies.forEach((frequency, index) => {
    const oscillator = audioContext!.createOscillator()
    const gain = audioContext!.createGain()

    const time = start + index * 0.18

    oscillator.type = 'sine'
    oscillator.frequency.value = frequency

    gain.gain.setValueAtTime(0.001, time)
    gain.gain.exponentialRampToValueAtTime(0.18, time + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.4)

    oscillator.connect(gain)
    gain.connect(audioContext!.destination)

    oscillator.start(time)
    oscillator.stop(time + 0.45)
  })
}

export async function playScheduledReminderSound() {
  if (isSoundEnabled()) {
    await playReminderSound()
  }
}
