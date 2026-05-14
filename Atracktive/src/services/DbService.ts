import {
  CapacitorSQLite,
  SQLiteConnection,
  SQLiteDBConnection,
} from "@capacitor-community/sqlite";

// insert a quick 30 minutes tutorial on how typescript works here...

const sqlite: SQLiteConnection = new SQLiteConnection(CapacitorSQLite);

//#region Data Classes

class Song {
  // no getters / setters yet for simplicity
  public id: number = 0;
  public title: string = "";
  public artist: string = "";
  public album: string = "";
  public release_year: string = "";
  public duration: number = 0;
  public file_path: string = "";
  public cover_path: string = "";
}

class Playlist {
  public id: number = 0;
  public title: string = "";
  public cover_path: string = "";
  public conns: number[] = []; // a list of playlists_songs table records
}

class Score {
  public id: number = 0;
  public username: string = '';
  public score: number = 0;
}

//#endregion Data Classes

class DbService {
  private db: SQLiteDBConnection | null = null; // the db connection used to do queries

  //#region Database
  /**
   * Initializes the Database, returns none if one already exists.
   * @returns initStatus: Bolean / true if success, false if not
   */
  async initDB() {
    if (this.db) return true;
    console.log("[INFO] Initializing Database...");
    try {
      const dbName = "atracktive-media-db";

      const consistency = await sqlite.checkConnectionsConsistency();
      const hasConnection = (await sqlite.isConnection(dbName, false)).result;
      const hasDatabase = (await sqlite.isDatabase(dbName)).result;

      console.log("hasConnection:", hasConnection);
      console.log("hasDatabase:", hasDatabase);

      if (consistency.result && hasConnection) {
        this.db = await sqlite.retrieveConnection(dbName, false);
      } else if (hasDatabase) {
        // database file exists, create connection to existing DB
        this.db = await sqlite.createConnection(
          dbName,
          false,
          "no-encryption",
          1,
          false,
        );
      } else {
        // first install only
        console.log("[INFO] Creating new DB...");
        this.db = await sqlite.createConnection(
          dbName,
          false,
          "no-encryption",
          1,
          false,
        );
      }
      await this.db.open();

      await this.db.execute("PRAGMA foreign_keys = ON;");

      // table creations
      await this.db.execute(`
                CREATE TABLE IF NOT EXISTS player_state (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    currentSongID TEXT NOT NULL,
                    currentTime REAL NOT NULL,
                    currentPlaylistID INTEGER NOT NULL,
                    currentOrder INTEGER NOT NULL,
                    isPlaying INTEGER NOT NULL, -- 1 is playing, 0 is not
                    timestamp INTEGER NOT NULL
                );
            `);

      await this.db.execute(`
                CREATE TABLE IF NOT EXISTS songs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    artist TEXT NOT NULL,
                    album TEXT NOT NULL,
                    release_year TEXT NOT NULL,
                    duration NUMERIC(6,2) NOT NULL,
                    file_path TEXT NOT NULL,
                    cover_path TEXT NOT NULL
                );
            `);

      await this.db.execute(`
                CREATE TABLE IF NOT EXISTS playlists ( -- 1st id will be reserved for all songs
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    cover_path TEXT NOT NULL
                );
            `);

      await this.db.execute(`
                CREATE TABLE IF NOT EXISTS playlists_songs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    playlist INTEGER,
                    song INTEGER,
                    FOREIGN KEY (playlist) REFERENCES playlists(id) ON DELETE CASCADE,
                    FOREIGN KEY (song) REFERENCES songs(id) ON DELETE CASCADE
                );
            `);

      // clone of playlist_songs but without playlist id since we only need it to store selected songs
      await this.db.execute(`
                CREATE TABLE IF NOT EXISTS temporary_playlist (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    playlist_name TEXT NOT NULL,
                    song INTEGER
                );
        `);

      // mini game
      await this.db.execute(`
                CREATE TABLE IF NOT EXISTS leaderboard (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT NOT NULL,
                    score INTEGER NOT NULL
                );
        `);

      console.log("[INFO] DB is Initialized.");
      return true;
    } catch (e) {
      console.error("[ERROR] DB initialization failed! ", e);
      return false;
    }
  }
  //#endregion Database

  //#region Player States
  /**
   * Deletes the current player state and save the new state to it.
   * @param currentSongID SongID of Song class
   * @param currentPlaylistID PlaylistID of Playlist class
   * @param currentOrder The position of the song in the playlisr
   * @param currentTime The progress of the song (e.g 00:13 / 03:45)
   * @param isPlaying If the song was playing or not
   */
  async savePlayerState(
    currentSongID: number,
    currentPlaylistID: number,
    currentOrder: number,
    currentTime: number,
    isPlaying: boolean,
  ) {
    try {
      // race condition or weird implementations check
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      // reset the player state
      await this.db.run(`
               DELETE FROM player_state; 
            `);

      // insert the new state
      await this.db.run(
        `
                INSERT INTO player_state 
                (
                    currentSongID, 
                    currentTime, 
                    currentPlaylistID, 
                    currentOrder, 
                    isPlaying, 
                    timestamp
                )
                VALUES (?, ?, ?, ?, ?, ?);
            `,
        [
          currentSongID,
          currentTime,
          currentPlaylistID,
          currentOrder,
          isPlaying ? 1 : 0,
          Date.now(),
        ],
      ); // prevents SQL injections

      console.log("[INFO] Player state is saved!");
    } catch (e) {
      console.error("[ERROR] Failed to save Player state! ", e);
    }
  }

  /**
   * Gets the saved player state, null if not found.
   * @returns Player_state | null
   */
  async getPlayerState() {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      // get the state
      const result = await this.db.query("SELECT * FROM player_state LIMIT 1;");

      // if something returns
      if (result.values && result.values.length > 0) {
        console.log("[INFO] Player state is retrieved!");
        return {
          currentSongID: result.values[0].currentSongID,
          currentTime: result.values[0].currentTime,
          currentPlaylistID: result.values[0].currentPlaylistID,
          currentOrder: result.values[0].currentOrder,
          isPlaying: result.values[0].isPlaying === 1,
          // if it is 0 return false, else return true
        };
      } else return null;
    } catch (e) {
      console.error("[ERROR] Failed to retrive Player state! ", e);
    }
  }

  /**
   * Deletes the Player state
   */
  async deletePlayerState() {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      // delete the state
      await this.db.run("DELETE FROM player_state");

      console.log("[INFO] Player state is deleted!");
    } catch (e) {
      console.error("[ERROR] Failed to delete Player state! ", e);
    }
  }

  //#endregion Player States

  //#region Songs

  /**
   * This function only appends the new songs to the database,
   * for overwriting the songs, you can use the function overwriteSongs instead.
   * @param songs A list of Song objects
   */
  async saveSongs(songs: Song[]) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      for (const song of songs) {
        console.log("Adding song ", song.title, " to db");
        const result = await this.db.run(
          `
                    INSERT INTO songs
                    (title, 
                    artist, 
                    album, 
                    release_year, 
                    duration, 
                    file_path, 
                    cover_path)
                    VALUES
                    (?, ?, ?, ?, ?, ?, ?);
                `,
          [
            song.title,
            song.artist,
            song.album,
            song.release_year,
            song.duration,
            song.file_path,
            song.cover_path,
          ],
        );
        if (result.changes) {
          console.log("[INFO] result: ", result.changes.values);
        }
      }

      console.log("[INFO] songs are appended!");
      const res = await this.db.query("SELECT COUNT(*) as count FROM songs;");
      if (res.values) console.log("Song count:", res.values[0].count ?? 0);
    } catch (e) {
      console.error("[ERROR] Failed to append songs! ", e);
    }
  }

  /**
   * This function overwrite songs to the database,
   * calls saveSongs internally.
   * @param songs A list of Song objects to be overwritten to
   */
  async overwriteSongs(songs: Song[]) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      // nuke the songs and start saving
      await this.db.run("DELETE FROM songs;");
      console.log("[INFO] songs are nuked!");
      await this.saveSongs(songs);
    } catch (e) {
      console.error("[ERROR] Failed to nuke and save songs! ", e);
    }
  }

  /**
   * Delete designated songs from the database.
   * @param songs Songs to be deleted
   */
  async deleteSongs(songs: Song[]) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      // since db already handles playlist connection we're good here
      for (const song of songs) {
        await this.db.run(
          `
                    DELETE FROM songs
                    WHERE file_path = ? 
                `,
          [song.file_path],
        );
      }
      console.log("[INFO] Deleted specific songs!");
    } catch (e) {
      console.error("[ERROR] Failed to delete specific songs! ", e);
    }
  }

  /**
   * Retrieve all songs from the database
   * @returns Song[] | []
   */
  async getSongs() {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      const result = await this.db.query("SELECT * FROM songs;");
      return result.values || [];
    } catch (e) {
      console.error("[ERROR] Failed to retrive songs! ", e);
      return [];
    }
  }

  /**
   * Fetch a song from the database by its ID.
   * @param songID
   * @returns Song object | null
   */
  async getSong(songID: number) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      const result = await this.db.query(
        `
                SELECT * FROM SONGS
                WHERE id = ?
                `,
        [songID],
      );
      if (result.values && result.values.length > 0) {
        const song = result.values[0];
        const returnValue: Song = new Song();
        returnValue.id = song.id;
        returnValue.title = song.title;
        returnValue.artist = song.artist;
        returnValue.album = song.album;
        returnValue.release_year = song.release_year;
        returnValue.duration = song.duration;
        returnValue.file_path = song.file_path;
        returnValue.cover_path = song.cover_path;
        return returnValue;
      } else return null;
    } catch (e) {
      console.error("[ERROR] Failed to retrive song! ", e);
      return null;
    }
  }

  //#endregion Songs

  //#region Playlists

  /**
   * this function only appends the new playlists to the database,
   * for overwriting the playlists, you can use the function overwritePlaylists instead.
   * @param playlists A list of Playlist objects
   */
  async savePlaylists(playlists: Playlist[]) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      for (const playlist of playlists) {
        const result = await this.db.run(
          `
                    INSERT INTO playlists
                    (title, cover_path)
                    VALUES
                    (?, ?);
                `,
          [playlist.title, playlist.cover_path],
        );

        if (!result.changes?.lastId) {
          throw new Error("[ERROR] Failed to get new playlist ID!");
        }

        const playlistId = result.changes.lastId;

        //each playlists also come with a list of connections
        for (const conn of playlist.conns) {
          // remember that conn is the songID
          await this.db.run(
            `
                    INSERT INTO playlists_songs
                    (playlist, song)
                    VALUES
                    (?, ?);
                `,
            [playlistId, conn],
          );
        }
      }

      console.log("[INFO] playlists are appended!");
    } catch (e) {
      console.error("[ERROR] Failed to append playlists! ", e);
    }
  }
  /**
   * This function overwrite songs to the database,
   * calls savePlaylists internally.
   * @param playlists A list of Playlist objects to be overwritten to
   */
  async overwritePlaylists(playlists: Playlist[]) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      // nuke the songs and start saving
      await this.db.run("DELETE FROM playlists;");
      console.log("[INFO] playlists are nuked!");
      await this.savePlaylists(playlists);
    } catch (e) {
      console.error("[ERROR] Failed to nuke and save playlists! ", e);
    }
  }

  /**
   * This function only retrives the playlists table data,
   * to retrive the songs within the playlists please use
   * the obtained results with getPlaylist()
   * @returns Playlist[] | []
   */
  async getPlaylists() {
    // this function only retrives the playlists table data, to retrive the songs within
    // please use the obtained results with getPlaylist()
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      // get the playlists and return them as json arr
      const result = await this.db.query("SELECT * FROM playlists;");
      return result.values || [];
    } catch (e) {
      console.error("[ERROR] Failed to retrive playlists! ", e);
      return [];
    }
  }

  /**
   * Returns a Playlist object, the conns are an array of songIDs,
   * to retrive the songs within, use getPlaylistSongs() instead.
   * @param playlistID
   * @returns Playlist | null
   */
  async getPlaylist(playlistID: number) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      const results = await this.db.query(
        `
                SELECT 
                  playlists.id AS id,
                  title,
                  cover_path,
                  playlists_songs.song AS conns
                FROM playlists
                INNER JOIN playlists_songs ON playlists_songs.playlist = playlists.id
                    WHERE playlists.id = ?;
                `,
        [playlistID],
      );

      if (results.values && results.values.length > 0) {
        const playlist = results.values[0];
        const returnValue = new Playlist();

        returnValue.id = playlist.id;
        returnValue.title = playlist.title;
        returnValue.cover_path = playlist.cover_path;
        returnValue.conns = results.values.map((conn) => conn.conns);

        return returnValue;
      } else return null;
    } catch (e) {
      console.error("[ERROR] Failed to retrive playlists! ", e);
      return null;
    }
  }

  /**
   * Returns an array of Song retrived from the playlists_songs table.
   * @param playlistID
   * @returns Song[] | []
   */
  async getPlaylistSongs(playlistID: number) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      // get the connections inside playlists_songs and return them as json arr
      const result = await this.db.query(
        `
                SELECT 
                    songs.id AS id,
                    songs.title AS title,
                    artist,
                    album,
                    release_year,
                    duration,
                    file_path,
                    songs.cover_path AS cover_path
                FROM songs
                    INNER JOIN playlists_songs ON playlists_songs.song = songs.id 
                    WHERE playlists_songs.playlist = ?
                    ORDER BY playlists_songs.id DESC;
                `,
        [playlistID],
      );
      // the query return structure resembles that of Song[] so we don't
      // have to do anything
      return result.values || [];
    } catch (e) {
      console.error("[ERROR] Failed to retrive playlists! ", e);
      return [];
    }
  }

  /**
   * Delete a designated playlist from the database
   * @param playlistID
   */
  async deletePlaylist(playlistID: number) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      await this.db.run(
        `
        DELETE FROM playlists
        WHERE id = ?
          `,
        [playlistID],
      );
      console.log("[INFO] Deleted a playlist!");
    } catch (e) {
      console.error("[ERROR] Failed to delete playlist! ", e);
      return;
    }
  }

  /**
   * Updates the system playlist (id is 1),
   * the function insert all songs into the said playlist
   * @returns
   */
  async updateSystemPlaylist() {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      // check if the system playlist is created
      const checkIfPlaylistExist = await this.db.query(
        "SELECT * FROM playlists WHERE id = 1;",
      );

      if (
        checkIfPlaylistExist.values &&
        checkIfPlaylistExist.values.length == 0
      ) {
        // check if the songs are already indexed
        const checkIfSongsAreIndexed = await this.db.query(
          "SELECT * FROM songs WHERE id = 1;",
        );
        if (
          checkIfSongsAreIndexed.values &&
          checkIfSongsAreIndexed.values.length > 0
        ) {
          await this.db.run(
            `
            INSERT INTO playlists (title, cover_path) VALUES (?, ?)
            `,
            [
              "All Songs",
              checkIfSongsAreIndexed.values[0].cover_path ??
                "/assets/song_cover_placeholder.png",
            ],
          );
        } else {
        }
      }

      // drop all connections in playlist related to playlist 1
      await this.db.run("DELETE FROM playlists_songs WHERE playlist = 1");

      // index all songs into the playlists_folder
      const songs: Song[] = await this.getSongs();
      for (let i: number = 0; i < songs.length; i++) {
        const song = songs[i];
        await this.db.run(
          `
          INSERT INTO playlists_songs
        (playlist, song)
        VALUES (?, ?)
          `,
          [1, song.id],
        );
      }
      // in the case where somehow a user is able to create a playlist before
      // indexing any songs, well they will get their playlist snatched by the app xd
      console.log("[INFO] System playlist is Updated! ");
    } catch (e) {
      console.error("[ERROR] Failed to update system playlist! ", e);
      return [];
    }
  }

  // temporary songs (selected songs id when creating playlist)
  /**
   * Saves the temporay songs associated with the temporary playlist.
   * This function is for when the user is selecting songs to be played in their
   * pending playlist.
   * @param playlistName
   * @param songIDs A list of song ids
   */
  async saveTemporaryPlaylist(playlistName: string, songIDs: number[]) {
    // auto delete the songs withit the temporary playlist
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      this.db.run(`
            DELETE FROM temporary_playlist;
        `);
      if (songIDs.length > 0) {
        for (const id of songIDs) {
          this.db.run(
            `
            INSERT INTO temporary_playlist
            (song, playlist_name)
            VALUES (?, ?);
          `,
            [id, playlistName],
          );
        }
      } else {
        this.db.run(
          `
            INSERT INTO temporary_playlist
            (song, playlist_name)
            VALUES (?, ?);
          `,
          [0, playlistName],
        );
      }

      console.log("[INFO] Saved temporary playlist!");
    } catch (e) {
      console.error("[ERROR] Failed to save temporary playlist! ", e);
    }
  }

  /**
   * Gets the temporay songs associated with the temporary playlist.
   * This function is for when the user is selecting songs to be played in their
   * pending playlist.
   * @returns {
   *      playlistName: string | undefined,
   *      songIDs: number[] | undefined
   *   }
   */
  async getTemporaryPlaylist() {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      const result = await this.db.query("SELECT * FROM temporary_playlist;");

      if (result.values && result.values.length > 0) {
        let playlistName: string = "";
        let songIDs: number[] = [];
        for (let i: number = 0; i < result.values.length; i++) {
          const record = result.values[i];
          playlistName = record.playlist_name;
          if (record.song != 0) {
            songIDs.push(record.song);
          }
        }
        console.log("[INFO] Retrieved temporary playlist!");
        return {
          playlistName: playlistName,
          songIDs: songIDs,
        };
      } else {
        console.log("[INFO] No temporary playlist found!");
        return {
          playlistName: undefined,
          songIDs: undefined,
        };
      }
    } catch (e) {
      console.error("[ERROR] Failed to retrieve temporary playlist! ", e);
    }
  }

  /**
   * Deletes the temporary playlist.
   */
  async deleteTemporaryPlaylist() {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");
      await this.db.run("DELETE FROM temporary_playlist;");
      console.log("[INFO] Deleted temporary playlist! ");
    } catch (e) {
      console.error("[ERROR] Failed to delete temporary playlist! ", e);
    }
  }

  //#endregion Playlists

  //#region Search

  /**
   * Search the songs from the database, does not search playlists.
   * @param query
   * @returns Song[] | []
   */
  async search(query: string) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      // search the songs and return the list based on title
      const result = await this.db.query(
        `
                SELECT * FROM songs
                WHERE title LIKE CONCAT('%',?,'%')
                ORDER BY title DESC;`,
        [query],
      );

      return result.values || [];
    } catch (e) {
      console.error("[ERROR] Search query failed! ", e);
      return [];
    }
  }

  //#endregion Search

  //#region Mini Game

  /**
   * Return random songs from database
   * @param numberOfSongs number of songs to be randomly retrieved
   * @returns Song[] | []
   */
  async getRandomSongs(numberOfSongs: number) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      const result = await this.db.query(
        `
                SELECT * FROM songs
                ORDER BY RANDOM() LIMIT ?;`,
        [numberOfSongs],
      );

      console.log("[INFO] Retrieved", numberOfSongs, "random songs!");
      return result.values || [];
    } catch (e) {
      console.error("[ERROR] Failed to retrieve random songs! ", e);
      return [];
    }
  }

  /**
   * Save score to database
   * @param username
   * @param score
   * @returns none
   */
  async saveScore(username: string, score: number) {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      const result = await this.db.run(
        `
                INSERT INTO leaderboard
                (username, score)
                VALUES (? ,?);`,
        [username, score],
      );

      console.log("[INFO] Added new score to database!");
      return;
    } catch (e) {
      console.error("[ERROR] Failed to add score! ", e);
      return;
    }
  }

  /**
   * Get all scores from database and sort it with the highest score at the top
   * @returns Score[] | []
   */
  async getScores() {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      const result = await this.db.query(
        `
                SELECT * FROM leaderboard
                ORDER BY score DESC;`,
      );

      console.log("[INFO] Retrieved scores!");
      return result.values || [];
    } catch (e) {
      console.error("[ERROR] Failed to retrieve scores! ", e);
      return [];
    }
  }

  /**
   * Nuke the leaderboard table.
   * @returns 
   */
  async deleteScores() {
    try {
      if (!this.db) throw new Error("[ERROR] DB is NOT initialized!");

      const result = await this.db.query(
        `
          DELETE FROM leaderboard;`,
      );

      console.log("[INFO] Reseted scores!");
      return;
    } catch (e) {
      console.error("[ERROR] Failed to reset scores! ", e);
      return;
    }
  }

  //#endregion Mini Game
}

export default new DbService();
export { Song, Playlist, Score };
