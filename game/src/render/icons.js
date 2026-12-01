// Tiny inline SVG icons. No image files anywhere in this project.

const S = (inner) => `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

export const ICON = {
  wood: S(`<g><rect x="2.5" y="8.5" width="19" height="6" rx="3" fill="#8a6a4a"/><rect x="4" y="14.5" width="16" height="5.6" rx="2.8" fill="#6f533a"/><ellipse cx="5.2" cy="11.5" rx="2.2" ry="2.6" fill="#d8b98f"/><ellipse cx="5.6" cy="17.3" rx="1.8" ry="2.2" fill="#c2a077"/><path d="M9 10.2h9" stroke="#a9895f" stroke-width="1" stroke-linecap="round"/></g>`),
  stone: S(`<g><path d="M12 3.2 20 8.6 18.2 18 6.4 19.4 3.4 10.4z" fill="#7d8fa0"/><path d="M12 3.2 15.6 12 18.2 18 6.4 19.4z" fill="#5d6e80"/><path d="M12 3.2 20 8.6 15.6 12z" fill="#a8b8c6"/></g>`),
  berry: S(`<g><path d="M12 12c0-4 1.6-6.4 4.6-7.4" stroke="#4f6b4a" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="9" cy="13.4" r="4.1" fill="#d4485a"/><circle cx="14.6" cy="14.6" r="3.6" fill="#b83447"/><circle cx="11.6" cy="18" r="3.2" fill="#e0586a"/><circle cx="8" cy="12.2" r="1.2" fill="#ff9aa6"/></g>`),
  kindling: S(`<g stroke="#8a6a4a" stroke-width="2.2" stroke-linecap="round"><path d="M4 18 15 6"/><path d="M8 20 20 9"/><path d="M3 12 12 4"/></g>`),
  dried: S(`<g><circle cx="8.4" cy="12" r="4" fill="#a83442"/><circle cx="15.2" cy="10.4" r="3.4" fill="#8e2a37"/><circle cx="13" cy="16.4" r="3.6" fill="#b93c4c"/><circle cx="7" cy="11" r="1.1" fill="#e58a94"/><circle cx="14" cy="9.4" r="0.9" fill="#d97682"/></g>`),
  torch: S(`<g><rect x="10.6" y="10" width="2.8" height="11" rx="1.4" fill="#6f533a"/><path d="M12 2.4c2.6 3 4 4.8 4 6.8a4 4 0 0 1-8 0c0-2 1.4-3.8 4-6.8z" fill="#ff8a3c"/><path d="M12 5.6c1.3 1.6 2 2.6 2 3.7a2 2 0 0 1-4 0c0-1.1.7-2.1 2-3.7z" fill="#ffe6a8"/></g>`),
  axe: S(`<g><path d="M8 21 13 8" stroke="#7a5a3f" stroke-width="2.6" stroke-linecap="round"/><path d="M11 8.6 15.4 3.4 20.4 6.6 17.4 12.4z" fill="#a9bac8"/><path d="M15.4 3.4 20.4 6.6 17.4 12.4z" fill="#7f92a3"/></g>`),
  pick: S(`<g><path d="M12 21V7" stroke="#7a5a3f" stroke-width="2.6" stroke-linecap="round"/><path d="M3.4 8.4C7 4.6 17 4.6 20.6 8.4" stroke="#a9bac8" stroke-width="2.8" fill="none" stroke-linecap="round"/><path d="M3.4 8.4 6 5.6M20.6 8.4 18 5.6" stroke="#cfdae4" stroke-width="2" stroke-linecap="round"/></g>`),
  spear: S(`<g><path d="M6 21 16.4 5.4" stroke="#7a5a3f" stroke-width="2.4" stroke-linecap="round"/><path d="M16.4 5.4 20.8 1.8 19.4 7.4z" fill="#cfdae4"/><path d="M13.6 8.4 15.6 9.8" stroke="#a98a63" stroke-width="1.8" stroke-linecap="round"/></g>`),
  campfireKit: S(`<g><path d="M12 3.4c2.4 3 3.6 4.6 3.6 6.4a3.6 3.6 0 0 1-7.2 0c0-1.8 1.2-3.4 3.6-6.4z" fill="#ff8a3c"/><path d="M6.4 15.4h11.2M5 19h14" stroke="#6f533a" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="14" r="2.2" fill="#ffe6a8"/></g>`),
  hutKit: S(`<g><path d="M12 3.6 21 20.4H3z" fill="#dfeef8"/><path d="M12 3.6 21 20.4h-9z" fill="#b9d2e3"/><path d="M12 12.6a3.4 3.4 0 0 1 3.4 3.4V20H8.6v-4a3.4 3.4 0 0 1 3.4-3.4z" fill="#0d1b2a"/></g>`),
  towerKit: S(`<g><rect x="11" y="8" width="2" height="13" fill="#6f533a"/><path d="M8.6 21 12 12l3.4 9" stroke="#8a6a4a" stroke-width="1.6" fill="none"/><rect x="8.6" y="2.6" width="6.8" height="6" rx="1.4" fill="#2c3d4c"/><rect x="10" y="4" width="4" height="3.2" rx="0.8" fill="#bfeaff"/></g>`),
  campfire: S(`<g><ellipse cx="12" cy="18.6" rx="8.4" ry="3" fill="#8fa0ae"/><path d="M12 4.4c2.8 3.6 4.2 5.4 4.2 7.4a4.2 4.2 0 0 1-8.4 0c0-2 1.4-3.8 4.2-7.4z" fill="#ff8a3c"/><path d="M12 8.6c1.4 1.8 2.1 2.8 2.1 3.9a2.1 2.1 0 0 1-4.2 0c0-1.1.7-2.1 2.1-3.9z" fill="#ffe6a8"/></g>`),
  wall: S(`<g><rect x="3" y="6" width="4" height="15" rx="1.4" fill="#6b5138"/><rect x="8.4" y="4" width="4" height="17" rx="1.4" fill="#7d6044"/><rect x="13.8" y="6.6" width="4" height="14.4" rx="1.4" fill="#6b5138"/><rect x="2.4" y="12" width="19.2" height="3" rx="1.4" fill="#4a3626"/></g>`),
  tower: S(`<g><rect x="11.2" y="9" width="1.8" height="12" fill="#6f533a"/><path d="M8 21 12 12l4 9" stroke="#8a6a4a" stroke-width="1.4" fill="none"/><circle cx="12" cy="5.4" r="3.4" fill="#8fd6ff"/><circle cx="12" cy="5.4" r="1.6" fill="#f0fbff"/></g>`),
  trap: S(`<g><ellipse cx="12" cy="18" rx="8.6" ry="3.4" fill="#5d6e80"/><path d="M4.4 16.6 7.4 7l2 9.6zM10 17.4 12 5l2 12.4zM15 16.8 17.2 7.4l2 9.2z" fill="#cfdae4"/></g>`),
  hut: S(`<g><path d="M3 20a9 9 0 0 1 18 0z" fill="#dfeef8"/><path d="M12 11a9 9 0 0 1 9 9h-9z" fill="#b9d2e3"/><path d="M12 20a4 4 0 0 1 4-4v4z" fill="#0d1b2a"/></g>`),
};

export function icon(id) {
  return ICON[id] || ICON.wood;
}