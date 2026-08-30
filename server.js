/* API e hospedagem do MyCifras para Railway: um acervo pessoal protegido por chave. */
'use strict';

var path = require('path');
var express = require('express');
var Pool = require('pg').Pool;
var port = process.env.PORT || 3000;
if (!process.env.DATABASE_URL) throw new Error('Conecte o PostgreSQL e defina DATABASE_URL.');

var pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});
var app = express();

app.use(express.json({ limit: '2mb' }));
app.use(function(req, res, next) {
    res.setHeader('Access-Control-Allow-Origin', process.env.CLIENT_ORIGIN || '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
});

function validSong(song) {
    return song && typeof song.id === 'string' && typeof song.titulo === 'string' &&
        typeof song.artista === 'string' && typeof song.tom === 'string' &&
        typeof song.letra === 'string' && typeof song.updatedAt === 'string';
}

app.post('/api/songs/sync', function(req, res, next) {
    var songs = Array.isArray(req.body.songs) ? req.body.songs : [];
    var deletedIds = Array.isArray(req.body.deletedIds) ? req.body.deletedIds : [];
    if (songs.length > 5000 || deletedIds.length > 5000 || songs.some(function(song) { return !validSong(song); })) {
        return res.status(400).json({ error: 'Dados de sincronização inválidos.' });
    }
    pool.connect().then(function(client) {
        return client.query('BEGIN').then(function() {
            return Promise.all(deletedIds.map(function(id) {
                return client.query('DELETE FROM songs WHERE song_id = $1', [String(id)]);
            }));
        }).then(function() {
            return Promise.all(songs.map(function(song) {
                return client.query(
                    'INSERT INTO songs (song_id, titulo, artista, tom, letra, updated_at) VALUES ($1,$2,$3,$4,$5,$6) ' +
                    'ON CONFLICT (song_id) DO UPDATE SET titulo=EXCLUDED.titulo, artista=EXCLUDED.artista, tom=EXCLUDED.tom, letra=EXCLUDED.letra, updated_at=EXCLUDED.updated_at ' +
                    'WHERE songs.updated_at <= EXCLUDED.updated_at',
                    [song.id, song.titulo, song.artista, song.tom, song.letra, song.updatedAt]
                );
            }));
        }).then(function() {
            return client.query('SELECT song_id AS id, titulo, artista, tom, letra, updated_at AS "updatedAt" FROM songs ORDER BY titulo');
        }).then(function(result) {
            return client.query('COMMIT').then(function() { client.release(); res.json({ songs: result.rows }); });
        }).catch(function(error) {
            return client.query('ROLLBACK').then(function() { client.release(); throw error; });
        });
    }).catch(next);
});

app.use(express.static(path.join(__dirname)));
app.use(function(error, req, res, next) {
    console.error(error);
    res.status(500).json({ error: 'Não foi possível concluir a operação agora.' });
});

pool.query('CREATE TABLE IF NOT EXISTS songs (song_id TEXT PRIMARY KEY, titulo TEXT NOT NULL, artista TEXT NOT NULL, tom TEXT NOT NULL, letra TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL);')
    .then(function() { app.listen(port, function() { console.log('MyCifras em execução na porta ' + port); }); })
    .catch(function(error) { console.error('Erro ao preparar o banco:', error); process.exit(1); });
