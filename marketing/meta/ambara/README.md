# Ambara by ZARI: Meta posts

Three 4:5 feed posts (2160x2700) in the Tanjore Villa Reserve layout, with the bottom kept clear for the Meta button.
The area behind the text is made by `.build/plate.py` from the floor colour of each photograph, not from black.

- `static/reserve/01-evening-of-your-own__4x5.jpg`: lounge, evening. Whole-villa stays.
- `static/reserve/02-being-together__4x5.jpg`: dining table and lounge. Venue hire.
- `static/reserve/03-stay-a-little-longer__4x5.jpg`: garden at dusk. Whole-villa stays. The plain white sky was replaced with a dusk tone (`.build/grade-garden.py`).

## Film: `video/a-day-together__*.mp4`

One 18.8s film (4:5 feed, 9:16 Stories and Reels) in the direction of the Tanjore Villa film: morning by the pool, evening in
the lounge, dinner together, then the garden after dark. The last frame is the ZARI logo
in the centre with the reserve line below, as in the first Tanjore Villa film. Only camera, light and
the pool water move. The sky above the villa in the last scene is extended and is not in the photograph. The score is the
Tanjore Villa one (`../tanjore-villa/.build/film-sound.py out.wav 18.8`), original, so there is no music to license. Rebuild with
`.build/grade-film.py`, `.build/film-type.js`, then `.build/film.py`.

Rebuild with `.build/render.js`; the grade and retouching are in `.build/grade.py`. Retouched out: family photographs,
wall switches, a camera, and marks on the plaster behind the sideboard. The ungraded originals are not stored here
because they show the family photographs.
