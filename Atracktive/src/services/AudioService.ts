import { CapacitorMediaStore } from "@odion-cloud/capacitor-mediastore";
import DbService, { Song, Playlist } from "./DbService";
import { Capacitor } from "@capacitor/core";

//#region Audio Service
// wrapper of the Media Session for easy usability
class AudioService {
  // song related info - player state
  private currentSong: Song = new Song();
  private currentPlaylist: Playlist = new Playlist();
  private isPlaying: boolean = false;
  private currentOrder: number = 0;
  private currentTime: number = 0;
  private songs: Song[] = [];

  private audio: HTMLAudioElement | null = null;

  private isInit: boolean = false;
  private intervalNum: number | null = null;

  // app reloaded stuff
  /**
   * Initializes Audio Player once.
   * @returns initStatus : Bolean / true if success, false if not
   */
  async initPlayer() {
    if (this.isInit) return true;

    // init listeners
    this.setupListeners();
    if (!this.audio) this.audio = new Audio();
    this.audio.onended = async (e: Event) => {
      await this.nextSong();
    };

    // init db
    if (!(await DbService.initDB())) return false;
    this.isInit = true;

    try {
      // get previous player_state if available
      const resource = await DbService.getPlayerState();
      if (resource) {
        // player state is available.
        const songId = resource.currentSongID;
        const currentSong = await DbService.getSong(songId);
        const currentPlaylist = await DbService.getPlaylist(
          resource.currentPlaylistID,
        );
        const isPlaying = resource.isPlaying;
        const currentOrder = resource.currentOrder;
        const currentTime = resource.currentTime;

        // check if null
        if (!currentSong || !currentPlaylist) {
          console.error("[ERROR] cannot find previous player state!");
          return false;
        }

        // get the songs from playlist
        const songs = await DbService.getPlaylistSongs(currentPlaylist.id);

        if (songs.length == 0) {
          console.error(
            "[ERROR] cannot find songs in the requested playlist: ",
            currentPlaylist.title,
          );
          return false;
        }

        this.currentSong = currentSong;
        this.currentPlaylist = currentPlaylist;
        this.isPlaying = isPlaying;
        this.currentOrder = currentOrder;
        this.currentTime = currentTime;
        this.songs = songs;

        // audio
        this.audio.src = encodeURI(Capacitor.convertFileSrc(currentSong.file_path));
        this.audio.currentTime = currentTime;

        if (isPlaying) {
          this.audio.play();
        }

        // setup the media session
        this.setupMediaSession();
      } else {
        // if not available return instead
        return true;
      }
    } catch (e) {
      console.error("[ERROR] cannot initialize player!", e);
      return false;
    }
  }

  /**
   * Setup Media Session using the plugin
   */
  private async setupMediaSession() {
    await CapacitorMediaStore.setMediaSession({
      title: this.currentSong.title,
      artist: this.currentSong.artist,
      album: this.currentSong.album,
      artworkUrl: this.currentSong.cover_path,
      duration: this.currentSong.duration / 1000, // convert from miliseconds to seconds
      smallIconName: "ic_notification", // Your app logo (24dp, monochrome)
    });

    // playback state
    if (this.isPlaying) {
      await CapacitorMediaStore.updatePlaybackState({ state: "playing" });
    } else {
      await CapacitorMediaStore.updatePlaybackState({ state: "paused" });
    }

    // progress sync
    if (this.intervalNum) clearInterval(this.intervalNum);
    this.intervalNum = setInterval(async () => {
      await CapacitorMediaStore.updatePositionState({
        position: this.audio?.currentTime ?? this.currentTime / 1000,
        duration: this.currentSong.duration / 1000,
        playbackRate: 1.0,
      });

      this.currentTime = this.audio?.currentTime ?? 0;

      // save player state to db
      await DbService.savePlayerState(
        this.currentSong.id,
        this.currentPlaylist.id,
        this.currentOrder,
        this.currentTime,
        this.isPlaying,
      );
    }, 1000);
  }

  /**
   * Set up listeners for Media Session
   */
  private async setupListeners() {
    // ignore error, addListener is added by capacitor on runtime.
    await CapacitorMediaStore.addListener(
      "mediaSessionAction",
      async (event: any) => {
        switch (event.action) {
          case "play":
            await this.resumeSong();
            break;

          case "pause":
            await this.pauseSong();
            break;

          case "nexttrack":
            await this.nextSong();
            break;

          case "previoustrack":
            await this.previousSong();
            break;

          case "seekto":
            await this.songSeekTo(event.extras.seekTime);
            break;
        }
      },
    );
  }

  // behaviours

  /**
   * Pauses the song
   */
  async pauseSong() {
    this.audio?.pause();
    this.isPlaying = false;
    await CapacitorMediaStore.updatePlaybackState({ state: "paused" });
  }

  /**
   * Resumes the song
   */
  async resumeSong() {
    this.audio?.play();
    this.isPlaying = true;
    await CapacitorMediaStore.updatePlaybackState({ state: "playing" });
  }

  /**
   * Loads the next song on the songs playlist, update order and media session info
   */
  async nextSong() {
    if (!this.audio) return;
    // gets the next index
    console.log("[INFO] Playing next song...");
    const newOrder: number = this.currentOrder + 1;
    if (newOrder == this.songs.length) {
      // set time to 0
      // and pause instead
      this.currentTime = 0;
      this.audio.currentTime = 0;
      this.audio.pause();
      return;
    }
    // load the next song
    this.currentOrder = newOrder;

    console.log("[INFO] songs info 3:");
    for (const song of this.songs) {
      console.log("id", song.id);
      console.log("title", song.title);
      console.log("artist", song.artist);
      console.log("path", song.file_path);
      console.log("cover", song.cover_path);
    }

    const nextSong = this.songs[newOrder];

    console.log("[INFO] Next song info:");
    console.log(nextSong.id);
    console.log(nextSong.title);
    console.log(nextSong.artist);
    console.log(nextSong.album);
    console.log(nextSong.cover_path);
    console.log(nextSong.file_path);
    console.log("Order: ", newOrder);

    this.isPlaying = true;
    this.currentTime = 0;
    this.audio.currentTime = 0;
    this.audio.src = encodeURI(Capacitor.convertFileSrc(nextSong.file_path));
    this.currentSong = nextSong;
    this.audio.play();
    this.setupMediaSession();
  }

  /**
   * Loads the previous song on the songs playlist, update order and media session info
   */
  async previousSong() {
    if (!this.audio) return;
    // gets the previous index
    console.log("[INFO] Playing previous song...");
    const newOrder: number = this.currentOrder - 1;
    if (newOrder < 0) {
      // set time to 0
      this.currentTime = 0;
      this.audio.currentTime = 0;
      return;
    }
    // load the previous song
    this.currentOrder = newOrder;
    const prevSong = this.songs[newOrder];
    this.isPlaying = true;
    this.currentTime = 0;
    this.audio.currentTime = 0;
    this.audio.src = encodeURI(Capacitor.convertFileSrc(prevSong.file_path));
    this.currentSong = prevSong;
    this.audio.play();
    this.setupMediaSession();
  }

  /**
   * set the song's time stamp and the Media Session info
   * @param time Timestamp in milisecond
   */
  async songSeekTo(time: number) {
    if (!this.audio) return;
    console.log("[INFO] Seeking time to ", time / 1000);
    this.currentTime = time;
    this.audio.currentTime = time; // somehow the time is in seconds now :d
  }

  /**
   * Load the song + playlist and play it
   * @param songID
   * @param playlistID
   */
  async playSong(songID: number, playlistID: number) {
    // get the songs and playlist from db
    const song = await DbService.getSong(songID);
    const playlist = await DbService.getPlaylist(playlistID);
    const songs = await DbService.getPlaylistSongs(playlistID);

    console.log("[INFO] songs info:");
    for (const song of songs) {
      console.log("id", song.id);
      console.log("title", song.title);
      console.log("artist", song.artist);
      console.log("path", song.file_path);
      console.log("cover", song.cover_path);
    }

    // check for null
    if (!song || !playlist || songs.length == 0) {
      console.error(
        "[ERROR] song or playlist does not exists! ",
        song,
        playlist,
        songs,
      );
      return;
    }

    // check if song is actually in the playlist
    const conns = playlist.conns;
    if (!conns.includes(songID)) {
      console.error(
        "[ERROR] Playlist does not have the requested song! Id checked: ",
        songID,
        "\nplaylist: ",
        playlist.title,
      );
      return;
    }

    // get the index of the song (first find first serve)
    const order = conns.findIndex((id) => {
      return id == songID;
    });
    if (order == -1) {
      console.error(
        "[ERROR] Playlist does not have the requested song! Id checked: ",
        songID,
        "\nplaylist: ",
        playlist.title,
      );
      return;
    }

    // setup and play audio
    console.log("[INFO] Playing song: ", song.title);
    if (!this.audio) {
      this.audio = new Audio();
    }
    this.audio.onended = async (e: Event) => {
      await this.nextSong();
    };
    this.audio.src = encodeURI(Capacitor.convertFileSrc(song.file_path));
    this.audio.currentTime = 0;

    this.currentOrder = order;
    this.currentTime = 0;
    this.currentSong = song;
    this.currentPlaylist = playlist;
    this.songs = songs;
    this.isPlaying = true;

    console.log("[INFO] songs info 2:");
    for (const song of this.songs) {
      console.log("id", song.id);
      console.log("title", song.title);
      console.log("artist", song.artist);
      console.log("path", song.file_path);
      console.log("cover", song.cover_path);
    }

    this.audio.play();
    this.setupMediaSession();
  }
  //#endregion Audio Service

  //#region Getters

  getCurrentSong() {
    return this.currentSong;
  }

  getCurrentPlaylist() {
    return this.currentPlaylist;
  }

  getIsPlaying() {
    return this.isPlaying;
  }

  getCurrentOrder() {
    return this.currentOrder;
  }

  getCurrentTime() {
    return this.currentTime;
  }

  getSongs() {
    return this.currentSong;
  }

  //#endregion Getters
}

export default new AudioService();
