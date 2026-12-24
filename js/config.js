// The public score board. While url is empty, scores stay on each player's device.
// Both values are public by design: the database only lets them call tilt_board and tilt_post.
window.TILT = {
  url: '',   // https://<project-ref>.supabase.co
  key: '',   // the project's publishable key, never the secret one
  link: 'https://kevinhegg.github.io/tilt/',
};
