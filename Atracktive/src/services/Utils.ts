class Utils {
  /**
   * Converts miliseconds into duration
   * @param duration duration in miliseconds
   * @returns formatted string in 00:00
   */
  public formatDurationMilisecond(duration: number) {
    if (!duration) return null;
    let seconds = Math.floor(duration / 1000);
    const minutes = Math.floor(seconds / 60);
    seconds = seconds - (minutes * 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  }
  /**
   * Converts seconds into duration
   * @param duration duration in seconds
   * @returns formatted string in 00:00
   */
  public formatDurationSecond(duration: number) {
    if (!duration) return null;
    let seconds = Math.floor(duration);
    const minutes = Math.floor(seconds / 60);
    seconds = seconds - (minutes * 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  }
}

export default new Utils();
