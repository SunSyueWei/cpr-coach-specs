// CprCoachAudioController — owns the 5 SFX AudioComponents (wired by bootstrap).
// Must not touch UI or scene layout; exposes play* methods for the session controller.

@component
export class CprCoachAudioController extends BaseScriptComponent {
  @input
  @widget(new SliderWidget(0, 1, 0.05))
  beatVolume: number = 0.8;

  @input
  @widget(new SliderWidget(0, 1, 0.05))
  sfxVolume: number = 0.6;

  @input beatAudio!: AudioComponent;
  @input tapAudio!: AudioComponent;
  @input clickAudio!: AudioComponent;
  @input chimeAudio!: AudioComponent;
  @input completeAudio!: AudioComponent;

  onAwake(): void {
    const wired: [string, AudioComponent][] = [
      ["beatAudio", this.beatAudio],
      ["tapAudio", this.tapAudio],
      ["clickAudio", this.clickAudio],
      ["chimeAudio", this.chimeAudio],
      ["completeAudio", this.completeAudio],
    ];
    for (const [name, comp] of wired) {
      if (isNull(comp)) print("[CprCoachAudioController] Unwired input: " + name + " (cue will be silent)");
    }
    this.createEvent("OnStartEvent").bind(() => this.onStart());
  }

  private onStart(): void {
    this.configure(this.beatAudio, this.beatVolume);
    this.configure(this.tapAudio, this.sfxVolume);
    this.configure(this.clickAudio, this.sfxVolume);
    this.configure(this.chimeAudio, this.sfxVolume);
    this.configure(this.completeAudio, this.sfxVolume);
  }

  private configure(comp: AudioComponent, volume: number): void {
    if (isNull(comp)) return;
    comp.playbackMode = Audio.PlaybackMode.LowLatency; // input-reactive cues
    comp.volume = volume;
  }

  // restart: stop first so rapid retriggers (beat/tap) replay from the start
  private fire(comp: AudioComponent, restart: boolean): void {
    if (isNull(comp)) return;
    if (restart && comp.isPlaying()) comp.stop(false);
    comp.play(1);
  }

  playBeat(): void { this.fire(this.beatAudio, true); }
  playTap(): void { this.fire(this.tapAudio, true); }
  playClick(): void { this.fire(this.clickAudio, false); }
  playChime(): void { this.fire(this.chimeAudio, false); }
  playComplete(): void { this.fire(this.completeAudio, false); }
}
