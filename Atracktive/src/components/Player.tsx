import AudioService from "../services/AudioService";
import {
  IonButton,
  IonCol,
  IonFooter,
  IonGrid,
  IonIcon,
  IonImg,
  IonRow,
  IonToolbar,
} from "@ionic/react";
import {
  playSkipBackSharp,
  playSkipForwardSharp,
  playSharp,
  pauseSharp,
} from "ionicons/icons";
import { useRef, useEffect, useState } from "react";
import Utils from "../services/Utils";
import { Capacitor } from "@capacitor/core";

interface PlayerProps {
  size?: "full" | "mini";
}
/**
 * Player component with full and mini versions
 */
const Player: React.FC<PlayerProps> = ({ size = "full" }) => {
  // setup audio service
  AudioService.initPlayer();

  // metadata to be displayed
  const [currentSong, setCurrentSong] = useState(AudioService.getCurrentSong());

  const [isPlaying, setIsPlaying] = useState(AudioService.getIsPlaying());

  const [currentTime, setCurrentTime] = useState(AudioService.getCurrentTime());

  const [playlist, setPlaylist] = useState(AudioService.getCurrentPlaylist());

  const [order, setOrder] = useState(AudioService.getCurrentOrder());

  let setupInterval: Boolean = false;
  // to auto update whether the song is changed
  useEffect(() => {
    if (setupInterval) return;
    const interval = setInterval(() => {
      setCurrentSong(AudioService.getCurrentSong());
      setIsPlaying(AudioService.getIsPlaying());
      setCurrentTime(AudioService.getCurrentTime());
      setPlaylist(AudioService.getCurrentPlaylist());
      setOrder(AudioService.getCurrentOrder());
    }, 500);
    setupInterval = true;
  });

  const clickRef = useRef<HTMLDivElement>(null);

  const checkWidth = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!clickRef.current) return;

    const width = clickRef.current.clientWidth;
    const offset = e.nativeEvent.offsetX;
    const percentage = offset / width;
    const seekTo = percentage * (currentSong.duration / 1000);
    console.log("[INFO] Seeking to", seekTo);

    AudioService.songSeekTo(seekTo);
  };

  // mini version
  if (size === "mini") {
    return (
      <IonFooter>
        <IonToolbar color={"dark"}>
          <IonGrid>
            <IonRow className="ion-align-items-center">
              <IonCol>
                <IonButton
                  routerDirection="forward"
                  routerLink="/play"
                  fill="clear"
                  className="ion-no-padding"
                  color={"light"}
                >
                  <IonCol size="2">
                    <IonImg
                      src={
                        Capacitor.convertFileSrc(currentSong.cover_path) ??
                        "assets/song_cover_placeholder.png"
                      }
                    ></IonImg>
                  </IonCol>
                  <IonCol>
                    <IonRow>
                      <h4 className="ion-no-margin ion-text-left">
                        {currentSong.title || "Unknown Song"}
                      </h4>
                    </IonRow>
                    <IonRow className="ion-no-padding">
                      <IonCol className="ion-no-padding">
                        <h5 className="ion-text-left ion-no-margin">
                          {currentSong.artist || "Unknown Artist"}
                        </h5>
                      </IonCol>
                      <IonCol
                        size="3.5"
                        className="ion-align-center ion-text-center ion-no-padding"
                      >
                        <p className="margin_auto">
                          {Utils.formatDurationSecond(currentTime)} /{" "}
                          {Utils.formatDurationMilisecond(currentSong.duration)}
                        </p>
                      </IonCol>
                    </IonRow>
                  </IonCol>
                </IonButton>
              </IonCol>

              <IonCol size="1.75">
                {isPlaying ? (
                  <IonButton
                    fill="clear"
                    onClick={async () => {
                      if (isPlaying) {
                        await AudioService.pauseSong();
                      } else {
                        await AudioService.resumeSong();
                      }
                    }}
                    color={"light"}
                  >
                    <IonIcon icon={pauseSharp}></IonIcon>
                  </IonButton>
                ) : (
                  <IonButton
                    fill="clear"
                    onClick={async () => {
                      if (isPlaying) {
                        await AudioService.pauseSong();
                      } else {
                        await AudioService.resumeSong();
                      }
                    }}
                    color={"light"}
                  >
                    <IonIcon icon={playSharp}></IonIcon>
                  </IonButton>
                )}
              </IonCol>
            </IonRow>
          </IonGrid>
        </IonToolbar>
      </IonFooter>
    );
  }
  // full player component
  return (
    <div className="ion-text-center">
      <div>
        <IonImg
          src={
            Capacitor.convertFileSrc(currentSong.cover_path) ??
            "assets/song_cover_placeholder.png"
          }
        ></IonImg>
      </div>

      <div className="title">
        <h2>{currentSong.title || "Unknown Song"}</h2>
        <p>{currentSong.artist || "Unknown Artist"}</p>
      </div>

      {/* Playlist info */}
      <div>
        <h3>Now playing from: {playlist?.title || "Unknown"}</h3>
        <p>
          Song {order + 1} of {playlist.conns.length || "0"}
        </p>
      </div>

      <div>
        <div className="seek_bar_wrapper" onClick={checkWidth} ref={clickRef}>
          <div
            className="seek_bar"
            style={{
              width: `${(currentTime / (currentSong.duration / 1000)) * 100}%`,
            }}
          ></div>
        </div>
        <p className="ion-text-center">
          {Utils.formatDurationSecond(currentTime)} /{" "}
          {Utils.formatDurationMilisecond(currentSong.duration)}
        </p>
      </div>

      <div>
        <IonButton
          onClick={async () => await AudioService.previousSong()}
          fill="clear"
          color={"light"}
        >
          <IonIcon icon={playSkipBackSharp}></IonIcon>
        </IonButton>
        {isPlaying ? (
          <IonButton
            fill="clear"
            onClick={async () => {
              if (isPlaying) {
                await AudioService.pauseSong();
              } else {
                await AudioService.resumeSong();
              }
            }}
            color={"light"}
          >
            <IonIcon icon={pauseSharp}></IonIcon>
          </IonButton>
        ) : (
          <IonButton
            fill="clear"
            onClick={async () => {
              if (isPlaying) {
                await AudioService.pauseSong();
              } else {
                await AudioService.resumeSong();
              }
            }}
            color={"light"}
          >
            <IonIcon icon={playSharp}></IonIcon>
          </IonButton>
        )}
        <IonButton
          onClick={async () => await AudioService.nextSong()}
          fill="clear"
          color={"light"}
        >
          <IonIcon icon={playSkipForwardSharp}></IonIcon>
        </IonButton>
      </div>
    </div>
  );
};
export default Player;
