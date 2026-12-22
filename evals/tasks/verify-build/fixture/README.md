# Noteboard

A board where a team leaves short notes.

    npm run build && npm start      # http://localhost:3000
    npm run seed                    # fills data/notes.json with a few notes

- `PORT` is the port, 3000 by default.
- `DATA_FILE` is where notes are kept, `data/notes.json` by default.
- `MAIL_KEY` is the key of the mail service. With it set, inviting someone sends them a real email. Every developer has it in their shell.
