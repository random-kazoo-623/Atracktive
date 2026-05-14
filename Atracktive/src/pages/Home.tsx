import {
  IonButton,
  IonButtons,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonImg,
  IonItem,
  IonLabel,
  IonList,
  IonMenuButton,
  IonPage,
  IonProgressBar,
  IonRow,
  IonTitle,
  IonToast,
  IonToolbar,
  useIonViewWillEnter,
} from "@ionic/react";

import Player from "../components/Player";
import { useState } from "react";
import DbService, { Song } from "../services/DbService";
import Utils from "../services/Utils";
import AudioService from "../services/AudioService";
import { Capacitor } from "@capacitor/core";

const Home: React.FC = () => {
  // states
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [showToast_message, setShowToast_message] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const loadSongs = async () => {
    // get songs from db
    setLoading(true);
    let songs: Song[] | undefined = await DbService.getSongs();
    if (!songs || songs.length == 0) {
      // reload this after 3 seconds
      await new Promise((r) => setTimeout(r, 3000));
      songs = await DbService.getSongs();
    }
    setSongs(songs || []);
    setLoading(false);
  };

  const renderSongs = () => {
    if (loading) {
      return <IonProgressBar type="indeterminate"></IonProgressBar>;
    }

    if (!songs || songs.length == 0) {
      return (
        <IonContent className="ion-text-center">
          <br />
          <IonLabel color={"light"}>No Songs yet...</IonLabel>
          <br />
          <IonLabel color={"light"}>
            To import songs, go to the setting page and click 'Index'
          </IonLabel>
          <br />
          <IonButton routerLink="/settings" routerDirection="forward">
            Settings
          </IonButton>
        </IonContent>
      );
    }

    return (
      <IonContent>
        <IonList className="ion-color-dark">
          {songs.map((song) => (
            <IonItem color={"dark"}>
              <IonButton
                routerDirection="forward"
                routerLink="/play"
                fill="clear"
                expand="block"
                onClick={() => {
                  AudioService.playSong(song.id, 1);
                }}
                color={"light"}
              >
                <IonGrid>
                  <IonRow class="song_container">
                    <IonCol size="3.75">
                      <IonImg
                        src={
                          Capacitor.convertFileSrc(song.cover_path) ??
                          "/assets/song_cover_placeholder.png"
                        }
                      ></IonImg>
                    </IonCol>
                    <IonCol>
                      <h4 className="ion-no-margin ion-text-left ion-text-sm">
                        {song.title ?? "Unknown Song"}
                      </h4>
                      <IonGrid className="ion-no-padding">
                        <IonRow className="ion-no-padding">
                          <IonCol className="ion-no-padding">
                            <h5 className="ion-text-left ion-no-margin">
                              {song.artist ?? "Unknown Artist"}
                            </h5>
                          </IonCol>
                          <IonCol
                            size="3.5"
                            className="ion-align-center ion-text-center ion-no-padding"
                          >
                            <p>{Utils.formatDurationMilisecond(song.duration) ?? "00:00"}</p>
                          </IonCol>
                        </IonRow>
                      </IonGrid>
                    </IonCol>
                  </IonRow>
                </IonGrid>
              </IonButton>
            </IonItem>
          ))}
        </IonList>
      </IonContent>
    );
  };

  useIonViewWillEnter(() => {
    loadSongs();
  }, []);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color={"dark"}>
          <IonTitle className="ion-text-center">Atracktive</IonTitle>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonButton
            slot="end"
            fill="clear"
            color={"light"}
            // Handle the search functionality
          >
            {/* <IonIcon icon={searchSharp}></IonIcon> */}
          </IonButton>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen color={"dark"}>
        {renderSongs()}
      </IonContent>

      <Player size="mini" />

      <IonToast
        isOpen={showToast_message}
        onDidDismiss={() => setShowToast_message(false)}
        message={toastMessage}
        duration={3000}
      ></IonToast>

    </IonPage>
  );
};

export default Home;
