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
  IonToolbar,
  useIonViewWillEnter,
} from "@ionic/react";
import Player from "../components/Player";
import { useState } from "react";
import DbService, { Playlist } from "../services/DbService";
import { Capacitor } from "@capacitor/core";
import AudioService from "../services/AudioService";

const Playlists: React.FC = () => {
  //  playlists
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPlaylists = async () => {
    setLoading(true);
    const resource: Playlist[] = await DbService.getPlaylists();
    let playlists: Playlist[] = []; // when .map fails and makes the compiler angry :d
    for (let i: number = 0; i < resource.length; i++) {
      const playlist = resource[i];
      const resc = await DbService.getPlaylist(playlist.id);
      if (resc) playlist.conns = resc?.conns;
      else playlist.conns = [0];
      playlists.push(playlist);
    }

    setPlaylists(playlists || []);
    setLoading(false);
  };

  const renderPlaylists = () => {
    if (loading) {
      return <IonProgressBar type="indeterminate"></IonProgressBar>;
    }
    if (!playlists || playlists.length == 0 || !playlists[0].conns) {
      return (
        <IonContent className="ion-text-center">
          <IonLabel color={"light"}>No Playlist yet...</IonLabel>
          <br />
          <IonLabel color={"light"}>
            To create a playlist, go to the setting page and click Add new
            Playlist.
          </IonLabel>
          <br />
          <IonButton routerLink="/settings" routerDirection="forward">
            Settings
          </IonButton>
        </IonContent>
      );
    }

    // split playlists into groups of 2
    // a nested array containing the elements that is an array of 2 playlists
    const playlistPairs: Playlist[][] = [];
    for (let i: number = 0; i < playlists.length; i += 2) {
      const playlist1 = playlists[i];
      let playlist2 = null;
      try {
        playlist2 = playlists[i + 1];
      } catch {
        playlist2 = null;
      }
      if (playlist2) {
        playlistPairs.push([playlist1, playlist2 ?? new Playlist()]);
      } else playlistPairs.push([playlist1]);
    }

    console.log("pairs", playlistPairs);

    return (
      <IonList className="dark_list">
        {playlistPairs.map((pair) => (
          <IonItem color={"dark"}>
            <IonGrid>
              <IonRow className="song_container">
                {pair.map((playlist) => (
                  <IonCol size="6">
                    <IonButton
                      routerDirection="forward"
                      routerLink="/play"
                      fill="clear"
                      expand="block"
                      onClick={() => {
                        AudioService.playSong(playlist.conns[0],  playlist.id);
                      }}
                      color={"light"}
                      className="ion-no-padding"
                    >
                      <div>
                        <IonImg
                          src={
                            Capacitor.convertFileSrc(playlist.cover_path) ??
                            "/assets/song_cover_placeholder.png"
                          }
                        ></IonImg>
                        <h3 className="ion-no-margin ion-text-center ion-text-sm">
                          {playlist.title}
                        </h3>
                      </div>
                    </IonButton>
                  </IonCol>
                ))}
              </IonRow>
            </IonGrid>
          </IonItem>
        ))}
      </IonList>
    );
  };

  useIonViewWillEnter(() => {
    loadPlaylists();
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
        {renderPlaylists()}
      </IonContent>
      <Player size="mini" />
    </IonPage>
  );
};

export default Playlists;
