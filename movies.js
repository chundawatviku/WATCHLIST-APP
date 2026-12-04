
const crypto = require("crypto");

module.exports = async (req, res) => {

  // Only allow POST requests
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  // Get password from request
  const enteredPassword = req.headers["x-owner-password"] || "";
  const correctPassword = process.env.OWNER_PASSWORD;

  // Check server configuration
  if (!correctPassword) {
    return res.status(500).json({
      error: "Owner password is not configured on server"
    });
  }

  // Secure password comparison
  const entered = Buffer.from(enteredPassword);
  const correct = Buffer.from(correctPassword);

  if (
    entered.length !== correct.length ||
    !crypto.timingSafeEqual(entered, correct)
  ) {
    return res.status(401).json({
      error: "Incorrect password"
    });
  }

  // Get action
  const { action, title, notes, id } = req.body || {};

  // Verify password
  if (action === "verify") {
    return res.status(200).json({
      success: true
    });
  }

  // Supabase server credentials
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(500).json({
      error: "Supabase server configuration is missing"
    });
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json"
  };

  try {

    // Add movie
    if (action === "add") {

      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          error: "Movie title is required"
        });
      }

      const response = await fetch(
        `${supabaseUrl}/rest/v1/movies`,
        {
          method: "POST",
          headers: {
            ...headers,
            Prefer: "return=representation"
          },
          body: JSON.stringify({
            title: title.trim().slice(0, 200),
            notes: typeof notes === "string"
              ? notes.trim().slice(0, 1000)
              : ""
          })
        }
      );

      const result = await response.text();

      return res.status(response.status).send(result);
    }

    // Delete movie
    if (action === "delete") {

      if (typeof id !== "string") {
        return res.status(400).json({
          error: "Movie ID is required"
        });
      }

      const response = await fetch(
        `${supabaseUrl}/rest/v1/movies?id=eq.${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          headers: headers
        }
      );

      if (!response.ok) {
        return res.status(response.status).json({
          error: "Could not delete movie"
        });
      }

      return res.status(200).json({
        success: true
      });
    }

    return res.status(400).json({
      error: "Invalid action"
    });

  } catch (error) {

    console.error(error);

    return res.status(500).json({
      error: "Server error"
    });

  }

};

