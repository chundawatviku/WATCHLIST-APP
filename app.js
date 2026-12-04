
// 1. Supabase connection

const SUPABASE_URL = "https://crwtheoxagpbglornedj.supabase.co";
const SUPABASE_KEY = "sb_publishable_Y9SYq4s-LKxDIBLRTFWyUw_D5ZP480s";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);


// 2. HTML elements

const passwordInput = document.getElementById("ownerPassword");
const unlockBtn = document.getElementById("unlockBtn");
const lockBtn = document.getElementById("lockBtn");
const loginStatus = document.getElementById("loginStatus");

const addSection = document.getElementById("addSection");
const movieForm = document.getElementById("movieForm");

const movieList = document.getElementById("movieList");
const movieCount = document.getElementById("movieCount");

let ownerPassword = "";


// 3. Update screen

function updateScreen() {

  const isOwner = Boolean(ownerPassword);

  passwordInput.hidden = isOwner;
  unlockBtn.hidden = isOwner;
  lockBtn.hidden = !isOwner;

  addSection.hidden = !isOwner;

  loginStatus.textContent = isOwner
    ? "Owner access unlocked!"
    : "Anyone can view the movie list.";

}


// 4. Send secure requests to backend

async function ownerRequest(action, extraData = {}) {

  const response = await fetch("/api/movies", {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
      "x-owner-password": ownerPassword
    },

    body: JSON.stringify({
      action,
      ...extraData
    })
  });

  const result = await response.json();

  if (!response.ok) {
    throw new Error(result.error || "Request failed");
  }

  return result;

}


// 5. Unlock owner access

unlockBtn.addEventListener("click", async () => {

  const password = passwordInput.value;

  if (!password) {
    alert("Please enter your password.");
    return;
  }

  loginStatus.textContent = "Checking password...";

  ownerPassword = password;

  try {

    await ownerRequest("verify");

    passwordInput.value = "";

    updateScreen();
    loadMovies();

  } catch (error) {

    ownerPassword = "";

    loginStatus.textContent = error.message;

  }

});


// 6. Lock editing

lockBtn.addEventListener("click", () => {

  ownerPassword = "";

  updateScreen();
  loadMovies();

});


// 7. Load public movie list

async function loadMovies() {

  movieList.textContent = "Loading movies...";

  const { data, error } = await supabaseClient
    .from("movies")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {

    movieList.textContent = "Error loading movies.";

    console.error(error);

    return;
  }

  movieList.replaceChildren();

  movieCount.textContent =
    `${data.length} movie(s) in your watchlist`;

  if (data.length === 0) {

    const message = document.createElement("p");

    message.className = "empty-message";
    message.textContent = "No movies added yet!";

    movieList.appendChild(message);

    return;
  }

  data.forEach((movie) => {

    const card = document.createElement("div");
    card.className = "movie-card";

    const details = document.createElement("div");

    const title = document.createElement("h3");
    title.textContent = movie.title;

    const notes = document.createElement("p");
    notes.textContent = movie.notes || "No notes";

    details.appendChild(title);
    details.appendChild(notes);

    card.appendChild(details);

    if (ownerPassword) {

      const deleteBtn = document.createElement("button");

      deleteBtn.textContent = "Delete";
      deleteBtn.className = "delete-btn";

      deleteBtn.addEventListener("click", () => {
        deleteMovie(movie.id);
      });

      card.appendChild(deleteBtn);

    }

    movieList.appendChild(card);

  });

}


// 8. Add movie

movieForm.addEventListener("submit", async (e) => {

  e.preventDefault();

  const title = document.getElementById("movieTitle").value.trim();

  const notes = document.getElementById("movieNotes").value.trim();

  if (!title) return;

  try {

    await ownerRequest("add", {
      title,
      notes
    });

    movieForm.reset();

    await loadMovies();

  } catch (error) {

    alert(error.message);

  }

});


// 9. Delete movie

async function deleteMovie(id) {

  if (!confirm("Are you sure you want to delete this movie?")) {
    return;
  }

  try {

    await ownerRequest("delete", {
      id
    });

    await loadMovies();

  } catch (error) {

    alert(error.message);

  }

}


// 10. Start app

updateScreen();
loadMovies();
