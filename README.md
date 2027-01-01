# My portfolio website

React, TypeScript, Vite and Tailwind, on Vercel.

```bash
npm install
npm run dev
```

## Editing the home page

The text is in `src/App.tsx`. Wrap a phrase in `<Word>` to underline it, and give it a `peek` to show a photo on hover. The photos are listed in `components/PeekStage.tsx`, and the small ones beside the words are in `public/assets/thumbs`.

## Reviews

`/reviews` reads a Notion table through `api/reviews.ts`. Edits show up on the site about a minute later, with no deploy.

### The table

| Column | Notion type | Notes |
| --- | --- | --- |
| Title | Title | The only one that's required |
| Type | Select | Movie, Anime, Manga or Book |
| Rating | Number | Out of 10 |
| Review | Text | |
| Recommended | Checkbox | Adds it to "Michael's recommended" |
| Year | Number | Filled in for you |
| By | Text | Filled in for you: director, studio or author |
| Poster | URL | Filled in for you |

When Year, By or Poster is empty, the site looks the title up (TMDB for movies, AniList for anime and manga, Open Library for books) and saves what it finds to the table. If it picks the wrong one, paste the right link or year over it. It never changes a filled cell.

The titles in the starter list use the pictures in `public/posters`.

### Connecting it

1. In Notion's [developer portal](https://app.notion.com/developers/connections), choose **New connection**, pick **API token**, and leave the token expiration at **No expiration**. (You need to be a workspace owner.)
2. In the connection's **Configuration** tab, copy the API token and allow it to read and update content.
3. In its **Content access** tab, choose **Edit access** and select the Reviews table.
4. In Vercel, under Settings > Environment Variables, add these for Production and Preview, then redeploy:
   - `NOTION_TOKEN`: the API token
   - `NOTION_REVIEWS_DB`: the table's id, the 32 characters at the end of its link (before any `?`)
   - `TMDB_TOKEN`: the free "API Read Access Token" from https://www.themoviedb.org/settings/api. Only movies need it.

Until that's done, and in `npm run dev`, the page shows the starter list in `src/data/reviews.json`.
