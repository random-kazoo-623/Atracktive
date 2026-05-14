import {
  IonButton,
  IonButtons,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonCheckbox,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonMenuButton,
  IonPage,
  IonPopover,
  IonProgressBar,
  IonRow,
  IonTitle,
  IonToast,
  IonToolbar,
  useIonRouter,
  useIonViewWillEnter,
} from "@ionic/react";

import DbService, { Playlist, Song } from "../services/DbService";
import { useState } from "react";
import {
  CapacitorMediaStore,
  MediaType,
} from "@odion-cloud/capacitor-mediastore";

const Settings: React.FC = () => {
  //  playlists
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);

  // popovers
  const [showPopover_new_playlist, setShowPopover_new_playlist] =
    useState(false);
  const [showPopover_del_playlist, setShowPopover_del_playlist] =
    useState(false);
  const [showPopoever_index_songs, setShowPopoever_index_songs] =
    useState(false);
    const [showPopoever_reset_scores, setshowPopoever_reset_scores] =
    useState(false);

  // toasts / eg in app notifications
  const [showToast_message, setShowToast_message] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // user input
  const [temporaryPlaylist, setTemporaryPlaylist] = useState<number[]>([]);
  const [temporaryPlaylistName, setTemporaryPlaylistName] = useState("");
  const [deletionPlaylists, setDeletionPlaylists] = useState<number[]>([]);

  // other
  const [songIndexProgress, setSongIndexProgress] = useState(0);
  const [indexStatus, setIndexStatus] = useState("");

  // behaviours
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
        <IonList className="ion-color-light">
          <IonItem>
            <IonLabel>No Playlists yet...</IonLabel>
          </IonItem>
        </IonList>
      );
    }

    // check if conns are populated

    return (
      <IonList className="ion-color-light">
        {playlists.map((playlist) => (
          <IonItem>
            <IonGrid>
              <IonRow>
                <IonCol size="6">
                  <IonLabel>{playlist.title}</IonLabel>
                </IonCol>
                <IonCol size="4">{playlist.conns.length} tracks</IonCol>
                <IonCol size="2">
                  <IonCheckbox
                    onIonChange={(e) => {
                      handleDeletionPlaylist(playlist.id, e.detail.checked!);
                    }}
                  ></IonCheckbox>
                </IonCol>
              </IonRow>
            </IonGrid>
          </IonItem>
        ))}
      </IonList>
    );
  };

  const handleDeletionPlaylist = (playlistID: number, status: boolean) => {
    if (status) {
      setDeletionPlaylists((prev) => {
        const newArr = [...prev, playlistID];
        console.log("[INFO] Current deletion playlists: ", newArr.length);
        return newArr;
      });
    } else {
      // remove from playlist instead
      setDeletionPlaylists((prev) => {
        let newArr: number[] = [];
        for (let i: number = 0; i < prev.length; i++) {
          const id = prev[i];
          if (id != playlistID) {
            newArr.push(id);
          }
        }
        console.log("[INFO] Current deletion playlists: ", newArr.length);
        return newArr;
      });
    }
    return;
  };

  const deletePlaylists = async () => {
    // validate and delete
    for (const playlistID of deletionPlaylists) {
      if (playlistID == 1) {
        // prevent system playlist from being deleted
        continue;
      }
      await DbService.deletePlaylist(playlistID);
      loadPlaylists(); // refresh for changes
    }
  };

  const indexSongs = async () => {
    setShowPopoever_index_songs(true);
    setToastMessage("Indexing songs...");
    setShowToast_message(true);

    // check and request permissions
    let perm = await CapacitorMediaStore.checkPermissions();

    if (!perm.readMediaAudio) {
      perm = await CapacitorMediaStore.requestPermissions({
        types: ["audio"],
      });
      if (!perm.readMediaAudio) {
        // display toast that perm is required.
        // for some reason these lines never gets called...
        setToastMessage("Permissions are required to scan music files.");
        setShowToast_message(true);
        setShowPopoever_index_songs(false);
        return;
      }
    }

    const audioFiles = await CapacitorMediaStore.getMediasByType({
      mediaType: MediaType.AUDIO, // the api document uses string, but apparently it does not work like that
      sortBy: "TITLE",
      includeExternal: true,
    });

    // retrieve the songs from db
    const currentSongs = await DbService.getSongs();
    let songsToIndex: Song[] = [];
    let songsToRemove: Song[] = [];

    // loop through audioFiles and check for 3 things
    // if the song is already in db -> skip
    // if the song is not in db -> index
    // if the song in currentSongs is not in audioFiles -> delete the song from db

    // 1st loop

    setIndexStatus("Discovering songs...");
    for (let i: number = 0; i < audioFiles.media.length; i++) {
      const song = audioFiles.media[i];
      setSongIndexProgress(i + 1);
      const alreadyExist = currentSongs.find((s) => s.file_path === song.uri);
      if (!alreadyExist) {
        // not in db -> assemble new record
        const songToIndex = new Song();
        songToIndex.title = song.title ?? "Unkown Song";
        songToIndex.artist = song.artist ?? "Unknown Artist";
        songToIndex.album = song.album ?? "";
        songToIndex.release_year = song.year?.toString() ?? "1970";
        songToIndex.duration = song.duration ?? 0;
        songToIndex.file_path = song.uri;
        // copy cover_path into app storage since android does not like app using
        // content:// files :(
        // albumcoveruri is not reliable if songs are without an album which
        // causes the system to not take their song cover and instead take the first
        // song cover in the folder as the albumuri
        if (song.albumArtUri) {
          try {
            songToIndex.cover_path = song.songCoverUri ?? song.albumArtUri;
          } catch (e) {
            console.log("error while extracting: ", e);
            songToIndex.cover_path = "/assets/song_cover_placeholder.png";
          }
        } else {
          songToIndex.cover_path = "/assets/song_cover_placeholder.png";
        }

        songsToIndex.push(songToIndex);
        console.log("indexed " + song.title);
      }
    }

    // 2nd loop
    currentSongs.forEach((song) => {
      const alreadyExist = audioFiles.media.find(
        (s) => s.uri === song.file_path,
      );

      if (!alreadyExist) {
        // not on disk -> delete from db
        songsToRemove.push(song);
      }
    });

    // call db
    setIndexStatus("Adding songs to database...");
    console.log("indexed songs " + songsToIndex.length);
    await DbService.deleteSongs(songsToRemove);
    await DbService.saveSongs(songsToIndex);

    // add/update the 1st playlist (system playlist)
    setIndexStatus("Updating database...");
    await DbService.updateSystemPlaylist();
    // display success toast
    setToastMessage("Files are indexed!");
    setShowToast_message(true);
    setShowPopoever_index_songs(false);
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

  const createPlaylist = async () => {
    // read values and validate
    // if playlist name / temporary playlist is empty
    const playlistName = temporaryPlaylistName;
    const songIDs = temporaryPlaylist;

    if (playlistName === "") {
      // do toast
      setToastMessage("Error, Playlist name cannot be empty!");
      setShowToast_message(true);
      return;
    }

    if (songIDs.length == 0) {
      // do toast
      setToastMessage("Error, No songs are selected!");
      setShowToast_message(true);
      return;
    }

    // get playlist cover
    const firstID = songIDs[0];

    const firstSong = await DbService.getSong(firstID);

    if (!firstSong || !firstSong?.cover_path) {
      // do toast
      setToastMessage("Error, Cannot find a playlist cover!");
      setShowToast_message(true);
      return;
    }

    // assemble data
    const newPlaylist = new Playlist();
    newPlaylist.title = playlistName;
    newPlaylist.cover_path = firstSong.cover_path;
    newPlaylist.conns = songIDs;

    await DbService.savePlaylists([newPlaylist]);
    await DbService.deleteTemporaryPlaylist();

    // delete data
    setTemporaryPlaylistName("");
    setTemporaryPlaylist([]);
    setToastMessage("Playlist added!");
    setShowToast_message(true);
    setShowPopover_new_playlist(false);
    loadPlaylists(); // refresh for changes
  };

  const ionRouter = useIonRouter();

  const redirectToPickSongs = async () => {
    const playlistName: string = temporaryPlaylistName;
    console.log("playlist name: ", playlistName);
    console.log("no of tracks ", temporaryPlaylist.length);
    const songIDs = temporaryPlaylist;

    if (playlistName === "") {
      // do toast
      setToastMessage("Error, Playlist name cannot be empty!");
      setShowToast_message(true);
      return;
    }

    // save to db
    await DbService.saveTemporaryPlaylist(playlistName, songIDs);

    // redirect to PickSongs
    ionRouter.push("/settings/pick-songs", "forward", "push");
    setShowPopover_new_playlist(false);
  };

  const resetLeaderboard = async () => {
    await DbService.deleteScores();
  };

  // run on page load
  useIonViewWillEnter(() => {
    loadPlaylists();
    fetchTemporaryPlaylist();
  }, []);

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar color={"dark"}>
          <IonTitle className="ion-text-center">Atracktive</IonTitle>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonButton slot="end" fill="clear" disabled>
            <IonIcon></IonIcon>
          </IonButton>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen color={"dark"}>
        <IonCard color={"dark"}>
          <IonCardHeader color={"dark"}>
            <IonCardTitle className="ion-text-center">
              Changing the Settings
            </IonCardTitle>
          </IonCardHeader>
          <IonCardContent>
            {/* media indexes */}
            <IonCard color={"light"}>
              <br />
              <h1 className="ion-text-center">Playlists Management</h1>
              {renderPlaylists()}

              <IonGrid>
                <IonRow>
                  <IonCol>
                    <IonButton
                      onClick={() => setShowPopover_new_playlist(true)}
                    >
                      Add new Playlist
                    </IonButton>

                    <IonPopover
                      isOpen={showPopover_new_playlist}
                      onDidDismiss={() => setShowPopover_new_playlist(false)}
                    >
                      <IonContent class="ion-padding">
                        <h2 className="ion-text-center">Add new Playlist</h2>
                        <IonGrid>
                          <IonRow>
                            <IonCol size="6">
                              <IonInput
                                placeholder="Playlist"
                                value={temporaryPlaylistName}
                                onIonInput={(e) => {
                                  setTemporaryPlaylistName(e.detail.value!);
                                }}
                              ></IonInput>
                            </IonCol>
                            <IonCol size="4">
                              <IonButton
                                onClick={() => {
                                  redirectToPickSongs();
                                }}
                              >
                                Browse
                              </IonButton>
                            </IonCol>
                          </IonRow>
                        </IonGrid>
                        <IonButton
                          expand="full"
                          onClick={() => {
                            createPlaylist();
                          }}
                        >
                          Add
                        </IonButton>
                      </IonContent>
                    </IonPopover>
                  </IonCol>
                  <IonCol>
                    <IonButton
                      onClick={() => setShowPopover_del_playlist(true)}
                    >
                      Remove Playlist
                    </IonButton>

                    <IonPopover
                      isOpen={showPopover_del_playlist}
                      onDidDismiss={() => setShowPopover_del_playlist(false)}
                    >
                      <IonContent class="ion-padding">
                        <h2>
                          Are you sure you want to delete the selected
                          playlists?
                        </h2>
                        <IonButton
                          expand="full"
                          onClick={() => {
                            setShowPopover_del_playlist(false);
                            deletePlaylists();
                          }}
                        >
                          Yes
                        </IonButton>
                        <IonButton
                          expand="full"
                          onClick={() => {
                            setShowPopover_del_playlist(false);
                          }}
                        >
                          {" "}
                          No
                        </IonButton>
                      </IonContent>
                    </IonPopover>
                  </IonCol>
                </IonRow>

                <IonRow>
                  <IonCol>
                    <IonButton expand="full" onClick={loadPlaylists}>
                      Refresh Playlist
                    </IonButton>
                  </IonCol>
                </IonRow>
              </IonGrid>
            </IonCard>

            {/* behaviours */}
            <IonCard color={"light"} className="ion-padding">
              <h1 className="ion-text-center">Other Settings</h1>
              <IonButton
                expand="full"
                onClick={() => {
                  indexSongs();
                }}
              >
                (Re)index Songs
              </IonButton>
              <IonButton
                expand="full"
                onClick={async () => {
                  setshowPopoever_reset_scores(true);
                }}
              >
                Reset Leaderboard
              </IonButton>
              <IonToast
                isOpen={showToast_message}
                onDidDismiss={() => setShowToast_message(false)}
                message={toastMessage}
                duration={3000}
              ></IonToast>
              <IonPopover
                isOpen={showPopoever_index_songs}
                onDidDismiss={() => setShowPopoever_index_songs(false)}
              >
                <IonContent class="ion-padding">
                  <h2 className="ion-text-center">Indexing Songs</h2>
                  <IonLabel className="ion-text-center">
                    Discovered {songIndexProgress} songs.
                  </IonLabel>
                  <br />
                  <IonLabel className="ion-text-center">{indexStatus}</IonLabel>
                </IonContent>
              </IonPopover>
            </IonCard>
          </IonCardContent>
        </IonCard>
      </IonContent>

      {/* more pop ups */}
      <IonPopover
        isOpen={showPopoever_reset_scores}
        onDidDismiss={() => setshowPopoever_reset_scores(false)}
      >
        <IonContent class="ion-padding">
          <h2>Are you sure you want to reset the score leaderboard?</h2>
          <IonButton
            expand="full"
            onClick={async () => {
              setshowPopoever_reset_scores(false);
              await resetLeaderboard();
            }}
          >
            Yes
          </IonButton>
          <IonButton
            expand="full"
            onClick={() => {
              setshowPopoever_reset_scores(false);
            }}
          >
            {" "}
            No
          </IonButton>
        </IonContent>
      </IonPopover>
    </IonPage>
  );
};

export default Settings;
