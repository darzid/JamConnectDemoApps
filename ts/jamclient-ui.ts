import {
  JamConnectClient,
  JamConnectClientState
} from "https://darzid.github.io/JamConnect/jamconnect.ts";

export interface BpmControllableAudio {
  setBpm(bpm: number): void;
}

export class JamClientUI {
  jcClient: JamConnectClient;
  audio?: BpmControllableAudio;
  btnInvite: HTMLButtonElement | null;
  btnJoin: HTMLButtonElement | null;
  btnResync: HTMLButtonElement | null;
  btnPlay: HTMLButtonElement | null;
  btnStop: HTMLButtonElement | null;
  prevState: JamConnectClientState | null;

  private _onStateChangedCallback?: (state: JamConnectClientState) => void;

  constructor(
    jamClient: JamConnectClient,
    jamConnectParentElementId: string,
    onStateChanged?: (state: JamConnectClientState) => void
  ) {
    this.jcClient = jamClient;
    this._onStateChangedCallback = onStateChanged;
    this.prevState = null;

    const html = `
      <div class="flex flex-wrap items-center gap-2">
        <button id="invite-btn" data-jamcommand="invite" class="px-4 py-2 hw-btn text-emerald-800 font-black rounded-lg text-xs sm:text-sm flex items-center gap-2 hover:bg-white">
          <i data-lucide="radio" class="w-4 h-4 fill-emerald-700"></i> INVITE
        </button>
        <button id="join-btn" data-jamcommand="join" class="px-4 py-2 hw-btn text-emerald-800 font-black rounded-lg text-xs sm:text-sm flex items-center gap-2 hover:bg-white">
          <i data-lucide="plug-zap" class="w-4 h-4 fill-emerald-700"></i> JOIN
        </button>
        <button id="resync-btn" data-jamcommand="resync" class="px-4 py-2 hw-btn text-emerald-800 font-black rounded-lg text-xs sm:text-sm flex items-center gap-2 hover:bg-white">
          <i data-lucide="cloud-sync" class="w-4 h-4 fill-emerald-700"></i> RESYNC
        </button>
      </div>`;

    const parent = document.getElementById(jamConnectParentElementId);
    if (parent) {
      parent.innerHTML += html;
    }

    this.btnInvite = document.querySelector<HTMLButtonElement>("button[data-jamcommand='invite']");
    this.btnJoin = document.querySelector<HTMLButtonElement>("button[data-jamcommand='join']");
    this.btnResync = document.querySelector<HTMLButtonElement>("button[data-jamcommand='resync']");
    this.btnPlay = document.querySelector<HTMLButtonElement>("button[data-jamcommand='play']");
    this.btnStop = document.querySelector<HTMLButtonElement>("button[data-jamcommand='stop']");

    this.btnInvite?.addEventListener("click", async () => {
      await this.jcClient.invite();
    });

    this.btnJoin?.addEventListener("click", async () => {
      await this.jcClient.join();
    });

    this.btnResync?.addEventListener("click", () => {
      this.jcClient.connector.resync();
    });
  }

  onStateChanged(state: JamConnectClientState): void {
    if (this.prevState && JSON.stringify(this.prevState) === JSON.stringify(state)) {
      return;
    }
    this.prevState = state;

    if (this.btnInvite) {
      this.btnInvite.disabled = !state.canInvite || state.isInviting;
      this.btnInvite.classList.toggle("active", state.userRole === "Host");
    }
    if (this.btnJoin) {
      this.btnJoin.disabled = !state.canJoin || state.isJoining;
      this.btnJoin.classList.toggle("active", state.userRole === "Guest");
    }
    if (this.btnResync) {
      this.btnResync.style.display =
        state.userRole === "Host" && state.isPlaying ? "flex" : "none";
    }
    if (this.btnPlay) {
      this.btnPlay.disabled = !state.canStart;
    }

    this.audio?.setBpm(state.bpm);

    this._onStateChangedCallback?.(state);
  }
}
