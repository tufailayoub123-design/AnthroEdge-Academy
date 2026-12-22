export default function sitemap() {
  return [
    "",
    "net",
    "upsc",
    "mocks",
    "notes",
    "pyqs",
    "about",
    "help",
    "contact",
  ].map((x) => ({
    url: "https://anthroedge-academy.broadriver16.chatgpt.site/" + x,
  }));
}
