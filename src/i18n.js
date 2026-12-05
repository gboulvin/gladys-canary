// Texts shown by the code (action messages, widget contents): the SDK takes
// multi-language objects and the core picks the user's language.
export const msg = (en, fr, de, es) => ({ en, fr, de, es });

export const MODE_LABELS = {
  home: msg('Home', 'Maison', 'Zuhause', 'En casa'),
  away: msg('Away', 'Absent', 'Abwesend', 'Fuera'),
  night: msg('Night', 'Nuit', 'Nacht', 'Noche'),
};
