import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonPage,
  IonProgressBar,
  IonRow,
  IonSearchbar,
  IonTitle,
  IonToast,
  IonToolbar,
  useIonRouter,
  useIonViewWillEnter,
} from "@ionic/react";

import { useEffect, useState } from "react";
import DbService, { Song } from "../services/DbService";
import { addSharp } from "ionicons/icons";

const PickSongs: React.FC = () => {
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);

  const [showToast_message, setShowToast_message] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const [temporaryPlaylist, setTemporaryPlaylist] = useState<number[]>([]);
  const [temporaryPlaylistName, setTemporaryPlaylistName] = useState("");

  const loadSongs = async () => {
    // get songs from db
    const songs: Song[] | undefined = await DbService.getSongs();
    setLoading(true);
    setSongs(songs || []);
    setLoading(false);
  };

  const renderSongs = () => {
    if (loading) {
      return <IonProgressBar type="indeterminate"></IonProgressBar>;
    }

    if (!songs || songs.length <= 0) {
      return (
        <IonContent className="ion-text-center">
          <IonLabel>No Songs yet...</IonLabel>
          <br />
          <IonLabel>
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
        <IonGrid>
          <IonRow>
            <IonCol>
              <IonLabel>Playlist name : {temporaryPlaylistName}</IonLabel>
            </IonCol>
            <IonCol>
              <IonLabel>Tracks: {temporaryPlaylist.length}</IonLabel>
            </IonCol>
          </IonRow>
        </IonGrid>
        <hr />
        <IonList>
          {songs.map((song) => (
            <IonItem>
              <IonGrid>
                <IonRow>
                  <IonCol>
                    <IonLabel>
                      {song.title} <br /> {song.artist}
                    </IonLabel>
                  </IonCol>
                  <IonCol size="2">
                    <IonButton
                      fill="clear"
                      onClick={() => {
                        addSongToPlaylist(song.id);
                      }}
                    >
                      <IonIcon icon={addSharp}></IonIcon>
                    </IonButton>
                  </IonCol>
                </IonRow>
              </IonGrid>
            </IonItem>
          ))}
        </IonList>
      </IonContent>
    );
  };

  const fetchTemporaryPlaylist = async () => {
    const resource = await DbService.getTemporaryPlaylist();
    // check if present
    if (resource && resource.playlistName && resource.songIDs) {
      if (resource.songIDs.length != 0) {
        // set temporary playlist songs
        setTemporaryPlaylist(resource.songIDs);
      }
      setTemporaryPlaylistName(resource.playlistName);
    }
  };

  const handleSearch = async (query: string) => {
    console.log("search query: ", query, ".");

    // db query
    const queriedSongs: Song[] = await DbService.search(query);
    setLoading(true);
    setSongs(queriedSongs || []);
    setLoading(false);
    renderSongs();
  };

  const addSongToPlaylist = (songID: number) => {
    setTemporaryPlaylist((prev) => {
      const updated = [...prev, songID];
      console.log("[INFO] Current Added tracks: ", updated.length);
      return updated;
    });
    setToastMessage("Added song to playlist. Press OK to confirm.");
    setShowToast_message(true);
    return;
  };

  const ionRouter = useIonRouter();

  const redirectToSettings = async () => {
    const playlistName = temporaryPlaylistName;
    const songIDs = temporaryPlaylist;

    // save to db and return
    await DbService.saveTemporaryPlaylist(playlistName, songIDs);
    ionRouter.push("/settings", "back", "push");
  };

  useIonViewWillEnter(() => {
    loadSongs();
    fetchTemporaryPlaylist();
  }, []);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color={"dark"}>
          <IonTitle className="ion-text-center">Atracktive</IonTitle>
          <IonButtons slot="start">
            <IonBackButton />
          </IonButtons>
          <IonButton
            slot="end"
            fill="clear"
            color={"light"}
            size="small"
            onClick={redirectToSettings}
          >
            OK
          </IonButton>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen class="ion-padding">
        <div>
          <h1 className="ion-text-center ion-no-margin">Pick Songs</h1>
        </div>
        <br />

        {/* Search bar */}
        <IonSearchbar
          placeholder="Song Name"
          onIonChange={(e) => {
            handleSearch(e.detail.value!);
          }}
        ></IonSearchbar>

        {/* song list */}
        {renderSongs()}
        <br />
        <br />
        <br />
        <IonToast
          isOpen={showToast_message}
          onDidDismiss={() => setShowToast_message(false)}
          message={toastMessage}
          duration={1000}
        ></IonToast>
      </IonContent>
    </IonPage>
  );
};

export default PickSongs;
