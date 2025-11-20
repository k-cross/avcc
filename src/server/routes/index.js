const os = require("os");
const db = require("db");

// SQLite usage
// https://github.com/WiseLibs/better-sqlite3
// https://github.com/WiseLibs/better-sqlite3/blob/master/docs/api.md

function buildRoutes(router) {
	router.get("/api/username", async (req, res) => {
		return res.send({ username: os.userInfo().username });
	});

	router.get("/api/files", async (req, res) => {
		const files = db.instance
			.prepare(
				`
        SELECT * FROM files
      `,
			)
			.all(); // use .get() to fetch a single row
		return res.send(files);
	});

	router.post("/api/files", async (req, res) => {
		const { description, file } = req.body;
		file.filename = getUniqueName(file.filename);
		const newFile = db.instance
			.prepare(
				`
        INSERT INTO files
          (description, filename, mimetype, src)
          VALUES
          (@description, @filename, @mimetype, @src)
          RETURNING *
      `,
			)
			.get({
				description,
				filename: file.filename,
				mimetype: file.mimetype,
				src: file.base64,
			});
		return res.send(newFile);
	});

	return router;
}

function getUniqueName(name) {
	// return early with same name if no match
	let n = db.instance
		.prepare(`SELECT count(id) AS amt FROM files WHERE filename = ?`)
		.get(name);
	if (n.amt === 0) {
		return name;
	}

	const ns = rightSplit(name);
	let uname;
	let ext;
	if (ns.length === 1) {
		uname = ns[0];
		ext = null;
	} else {
		uname = ns[0];
		ext = ns[1];
	}

	n = db.instance
		.prepare(`SELECT count(id) AS amt FROM files WHERE filename LIKE '${uname}%'`)
		.get();

	let fullName;
	if (ext) {
		fullName = `${uname}(${n.amt}).${ext}`;
	} else {
		fullName = `${uname}(${n.amt})`;
	}
	return fullName;
}

function rightSplit(s, separator) {
	const index = s.lastIndexOf(separator);
	if (index === -1) return [s];
	return [s.slice(0, index), s.slice(index + separator.length)];
}

module.exports = buildRoutes;
