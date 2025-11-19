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
	console.log(name)
	const n = db.instance
		.prepare(`SELECT filename FROM files WHERE filename = '${name}'`)
		.get();
	if (n === undefined) {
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

	// get all similar name references
	const similarNames = db.instance
		.prepare(`SELECT filename FROM files WHERE filename LIKE '${uname}%'`)
		.all();

	// get numbers inside ()
	const numbers = similarNames.map((str) => {
		const match = str.match(/\((\d+)\)/);
		return match ? parseInt(match[1], 10) : NaN;
	});

	// find max value
	let maxValue = numbers[0];

	numbers.forEach((num, _i) => {
		if (num > maxValue) {
			maxValue = num;
		}
	});

	let fullName;
	if (ext) {
		fullName = `${uname}(${maxValue + 1}).${ext}`;
	} else {
		fullName = `${uname}(${maxValue + 1})`;
	}
	return fullName;
}

function rightSplit(s, separator) {
	const index = s.lastIndexOf(separator);
	if (index === -1) return [s];
	return [s.slice(0, index), s.slice(index + separator.length)];
}

module.exports = buildRoutes;
