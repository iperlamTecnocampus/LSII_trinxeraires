# Mock data loader

This one-shot Python service imports a `videoGrabber` directory into the
production PostgreSQL database and uploads its media through FileAPI. It runs
as part of `compose.yaml`; `trinx_web` starts only after the loader exits
successfully.

## Configure and run

Set `MOCK_DATA_DIR` in the shell or Compose `.env` file to the **host**
directory containing matching `<id>.mp4`, `<id>.webp`, and `<id>.json` files.
For example:

```dotenv
MOCK_DATA_DIR=/home/lluna/videograbber
ENV_PROTUBE_DB=protube
ENV_PROTUBE_DB_USER=protube
ENV_PROTUBE_DB_PASS=change-me
```

Then run:

```sh
docker compose up --build
```

The directory is mounted read-only. The loader validates all metadata and
media files before uploading anything. PostgreSQL connection settings reuse
the existing `ENV_PROTUBE_DB_*` variables. The FileAPI URL defaults to the
Compose service address.

## Import behavior

* FileAPI stores each MP4 and thumbnail and returns the FIDs saved with the
  video rows. A PostgreSQL import ledger lets a retry reuse completed uploads.
* The importer creates deterministic mock user accounts for source channels
  and comment authors. They are database records and are not Google OAuth
  identities.
* Categories, video metadata, comments, and per-user like rows are inserted
  directly into PostgreSQL. The importer creates the minimal tables needed
  before the backend starts; Hibernate creates/updates the rest of its schema
  during backend startup.
* Video likes are capped at 50 per video. Comment likes are also capped at 50
  per comment, so unusually large source counts do not generate huge user and
  interaction tables. The current input set has enough distinct commenter
  accounts for both caps.
* Comment text is truncated to the database's 2,000-character limit with a
  warning. A completed marker keyed as `videograbber-mock-v1` makes later
  Compose starts skip the import.

To intentionally load a changed dataset later, change `DATASET_KEY` in
`loader.py` and rebuild the image. Do not remove the marker for a live
deployment unless duplicate mock content is intended.

## Tests

Run the standard-library unit tests in the loader image/environment:

```sh
python -m unittest discover -s tooling/mockDataLoader -p 'test_*.py'
```
