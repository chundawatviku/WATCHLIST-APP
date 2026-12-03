
// 1. Connect to Supabase

const SUPABASE_URL = "https://crwtheoxagpbglorned.supabase.co";

const SUPABASE_KEY = "sb_publishable_Y9SYq4s-LKxDIBLRTFWyUw_D5ZP480s";

// Your Supabase account's User ID
const OWNER_UID = "028b3189-d253-4a87-bb55-e4be7923f9bf";

const supabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);


// 2. Get HTML elements

const loginForm = document.getElementById("loginForm");
const logoutBtn = document.getElementById("logoutBtn");
const loginStatus = document.getElementById("loginStatus");

const addSection = document.getElementById("addSection");
const movieForm = document.getElementById("movieForm");

const movieList = document.getElementById("movieList");
const movieCount = document.getElementById("movieCount");

let currentUser = null;


// 3. Show the correct controls

function updateScreen() {

  const isOwner =
    currentUser && currentUser.id === OWNER_UID;

  loginForm.hidden = !!currentUser;
  logoutBtn.hidden = !currentUser;
  addSection.hidden = !isOwner;

  loginStatus.textContent = isOwner
    ? "You are logged in as the owner!"
    : currentUser
      ? "You are logged in, but cannot manage this list."
      : "Anyone can view the movie list.";

}


// 4. Load movies from Supabase

async function loadMovies() {

  movieList.textContent = "Loading movies...";

  const { data, error } = await supabase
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

  const isOwner =
    currentUser && currentUser.id === OWNER_UID;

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

    // Only owner gets delete button

    if (isOwner) {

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


// 5. Owner login

loginForm.addEventListener("submit", async (e) => {

  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  loginStatus.textContent = "Logging in...";

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email,
    password: password
  });

  if (error) {
    loginStatus.textContent = error.message;
    return;
  }

  currentUser = data.user;

  updateScreen();
  loadMovies();

  loginForm.reset();

});


// 6. Logout

logoutBtn.addEventListener("click", async () => {

  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error(error);
    return;
  }

  currentUser = null;

  updateScreen();
  loadMovies();

});


// 7. Add a movie

movieForm.addEventListener("submit", async (e) => {

  e.preventDefault();

  if (!currentUser || currentUser.id !== OWNER_UID) {
    alert("Only the owner can add movies.");
    return;
  }

  const title = document.getElementById("movieTitle").value.trim();

  const notes = document.getElementById("movieNotes").value.trim();

  if (!title) return;

  const { error } = await supabase
    .from("movies")
    .insert([
      {
        title: title,
        notes: notes
      }
    ]);

  if (error) {
    alert("Could not add movie: " + error.message);
    return;
  }

  movieForm.reset();

  loadMovies();

});


// 8. Delete a movie

async function deleteMovie(id) {

  if (!currentUser || currentUser.id !== OWNER_UID) {
    return;
  }

  const confirmDelete = confirm(
    "Are you sure you want to delete this movie?"
  );

  if (!confirmDelete) return;

  const { error } = await supabase
    .from("movies")
    .delete()
    .eq("id", id);

  if (error) {
    alert(error.message);
    return;
  }

  loadMovies();

}


// 9. Check login when website opens

async function startApp() {

  const { data, error } = await supabase.auth.getSession();

  if (error) {
    console.error(error);
  }

  currentUser = data.session?.user || null;

  updateScreen();

  loadMovies();

}


// Start the application

startApp();


// Update screen when authentication changes

supabase.auth.onAuthStateChange((_event, session) => {

  currentUser = session?.user || null;

  updateScreen();

  loadMovies();

});
