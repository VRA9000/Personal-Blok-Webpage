const $ = s => document.querySelector(s);

// ---------- Storage (saved in the visitor's own browser) ----------
const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch { return fallback; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { alert("Storage is full. Try fewer or smaller images."); return false; }
};
const esc = s => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = t => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

// ---------- Explore button ----------
$("#explore").onclick = () => $("#posts-section").scrollIntoView();

// ---------- Image slider ----------
const slides = [...document.querySelectorAll(".slide")];
const dotsBox = $(".dots");
let current = 0, timer;

slides.forEach((_, i) => {
  const b = document.createElement("button");
  b.setAttribute("aria-label", "Go to slide " + (i + 1));
  b.onclick = () => { show(i); restart(); };
  dotsBox.appendChild(b);
});
function show(i) {
  current = (i + slides.length) % slides.length;
  slides.forEach((s, n) => s.classList.toggle("active", n === current));
  [...dotsBox.children].forEach((d, n) => d.classList.toggle("on", n === current));
}
function restart() { clearInterval(timer); timer = setInterval(() => show(current + 1), 5000); }
$(".prev").onclick = () => { show(current - 1); restart(); };
$(".next").onclick = () => { show(current + 1); restart(); };
show(0); restart();

// ---------- Lightbox (any image with class "zoom") ----------
const box = $("#lightbox");
document.addEventListener("click", e => {
  if (e.target.matches("img.zoom")) {
    box.querySelector("img").src = e.target.src;
    box.hidden = false;
  } else if (!box.hidden && !e.target.matches("#lightbox img")) {
    box.hidden = true;
  }
});
document.addEventListener("keydown", e => { if (e.key === "Escape") box.hidden = true; });

// ---------- Posts ----------
const samplePosts = [
  {
    id: 1, date: Date.now() - 86400000 * 3,
    title: "A slow morning by the sea",
    text: "We woke up early, grabbed coffee and walked along the shore while the town was still quiet. The water was calm, the light was golden, and nobody was in a hurry.",
    images: ["https://picsum.photos/seed/shore1/800/600", "https://picsum.photos/seed/shore2/800/600"]
  },
  {
    id: 2, date: Date.now() - 86400000 * 8,
    title: "Three small cafés worth the detour",
    text: "Good coffee, warm bread and friendly faces. Here are the places I keep going back to, and what I order every time.",
    images: ["https://picsum.photos/seed/cafe1/800/600", "https://picsum.photos/seed/cafe2/800/600", "https://picsum.photos/seed/cafe3/800/600"]
  }
];
let posts = load("blog-posts", null);
if (!posts) { posts = samplePosts; save("blog-posts", posts); }

function renderPosts() {
  $("#posts").innerHTML = posts.length ? posts.map(p => `
    <article class="post">
      <h3>${esc(p.title)}</h3>
      <p class="date">${fmt(p.date)}</p>
      <div class="gallery">${p.images.map(src => `<img class="zoom" src="${esc(src)}" alt="${esc(p.title)}" loading="lazy">`).join("")}</div>
      <p>${esc(p.text)}</p>
      <button class="del" data-id="${p.id}">Delete post</button>
    </article>`).join("") : '<p class="empty">No posts yet. Click "New post" to write the first one.</p>';
}
$("#posts").addEventListener("click", e => {
  if (e.target.matches(".del") && confirm("Delete this post?")) {
    posts = posts.filter(p => p.id !== +e.target.dataset.id);
    save("blog-posts", posts); renderPosts();
  }
});

$("#toggle-form").onclick = () => { $("#post-form").hidden = !$("#post-form").hidden; };

// Shrink uploaded photos so they fit in browser storage
const readImage = file => new Promise(resolve => {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1000 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = img.width * k; c.height = img.height * k;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.src = reader.result;
  };
  reader.readAsDataURL(file);
});

$("#post-form").onsubmit = async e => {
  e.preventDefault();
  const images = await Promise.all([...$("#p-files").files].map(readImage));
  if ($("#p-url").value.trim()) images.push($("#p-url").value.trim());
  posts.unshift({ id: Date.now(), date: Date.now(), title: $("#p-title").value.trim(), text: $("#p-text").value.trim(), images });
  if (save("blog-posts", posts)) { e.target.reset(); e.target.hidden = true; renderPosts(); }
  else posts.shift();
};
renderPosts();

// ---------- Comments ----------
let comments = load("blog-comments", []);
function renderComments() {
  $("#comment-list").innerHTML = comments.length ? comments.map(c => `
    <div class="comment"><b>${esc(c.name)}</b><small>${fmt(c.date)}</small><p>${esc(c.text)}</p></div>`).join("")
    : '<p class="empty">No comments yet. Be the first to share your opinion.</p>';
}
$("#comment-form").onsubmit = e => {
  e.preventDefault();
  comments.unshift({ name: $("#c-name").value.trim(), text: $("#c-text").value.trim(), date: Date.now() });
  save("blog-comments", comments);
  e.target.reset(); renderComments();
};
renderComments();
