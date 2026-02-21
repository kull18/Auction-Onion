-- ============================================================
--  Live Auction – MySQL Database Script
--  Proyecto: Aplicaciones en Tiempo Real
--  Ejecutar: mysql -u root -p < database.sql
-- ============================================================

-- Crear y seleccionar la base de datos
CREATE DATABASE IF NOT EXISTS live_auction
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE live_auction;

-- ─── TABLA 1: PARTICIPANTS ────────────────────────────────────
CREATE TABLE IF NOT EXISTS participants (
    id              VARCHAR(50)  PRIMARY KEY,
    nickname        VARCHAR(100) NOT NULL,
    avatar_url      TEXT,
    connected_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    disconnected_at DATETIME     NULL,
    is_active       TINYINT(1)   NOT NULL DEFAULT 1,
    created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_participants_active ON participants(is_active);

-- ─── TABLA 2: BIDS ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS bids (
    id          CHAR(36)       PRIMARY KEY,
    user_id     VARCHAR(50)    NOT NULL,
    amount      DECIMAL(10,2)  NOT NULL,
    status      ENUM('accepted','rejected') NOT NULL DEFAULT 'accepted',
    created_at  DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_bids_user FOREIGN KEY (user_id)
        REFERENCES participants(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_bids_user_id  ON bids(user_id);
CREATE INDEX idx_bids_status   ON bids(status);
CREATE INDEX idx_bids_created  ON bids(created_at);

-- ─── TABLA 3: AUCTION_RESULTS ─────────────────────────────────
CREATE TABLE IF NOT EXISTS auction_results (
    id                  CHAR(36)       PRIMARY KEY,
    winner_user_id      VARCHAR(50)    NULL,
    final_price         DECIMAL(10,2)  NOT NULL DEFAULT 0,
    total_bids          INT            NOT NULL DEFAULT 0,
    total_participants  INT            NOT NULL DEFAULT 0,
    started_at          DATETIME       NULL,
    ended_at            DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_result_winner FOREIGN KEY (winner_user_id)
        REFERENCES participants(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ─── VISTAS ──────────────────────────────────────────────────

-- Vista: Ranking de participantes por actividad
CREATE OR REPLACE VIEW v_ranking_participantes AS
SELECT
    p.id,
    p.nickname,
    p.avatar_url,
    p.is_active,
    COUNT(b.id)                                                     AS total_pujas,
    SUM(CASE WHEN b.status = 'accepted' THEN 1 ELSE 0 END)         AS pujas_aceptadas,
    SUM(CASE WHEN b.status = 'rejected' THEN 1 ELSE 0 END)         AS pujas_rechazadas,
    MAX(b.created_at)                                               AS ultima_puja
FROM participants p
LEFT JOIN bids b ON b.user_id = p.id
GROUP BY p.id, p.nickname, p.avatar_url, p.is_active
ORDER BY pujas_aceptadas DESC;

-- Vista: Historial de pujas con nickname
CREATE OR REPLACE VIEW v_historial_pujas AS
SELECT
    b.id,
    b.amount,
    b.status,
    b.created_at,
    p.id        AS user_id,
    p.nickname,
    p.avatar_url
FROM bids b
INNER JOIN participants p ON p.id = b.user_id
ORDER BY b.created_at DESC;

-- Vista: Resumen de la última subasta
CREATE OR REPLACE VIEW v_resumen_subasta AS
SELECT
    ar.id,
    ar.final_price,
    ar.total_bids,
    ar.total_participants,
    ar.started_at,
    ar.ended_at,
    TIMESTAMPDIFF(SECOND, ar.started_at, ar.ended_at) AS duracion_segundos,
    p.nickname   AS winner_nickname,
    p.avatar_url AS winner_avatar
FROM auction_results ar
LEFT JOIN participants p ON p.id = ar.winner_user_id
ORDER BY ar.ended_at DESC
LIMIT 1;

-- ─── STORED PROCEDURES ───────────────────────────────────────

-- Procedimiento: obtener participantes con estadísticas
DELIMITER $$
CREATE PROCEDURE IF NOT EXISTS sp_get_participants()
BEGIN
    SELECT
        p.id,
        p.nickname,
        p.avatar_url    AS avatarUrl,
        p.connected_at  AS connectedAt,
        p.disconnected_at AS disconnectedAt,
        p.is_active     AS isActive,
        COUNT(b.id)     AS bidCount,
        MAX(b.created_at) AS lastBidAt
    FROM participants p
    LEFT JOIN bids b ON b.user_id = p.id AND b.status = 'accepted'
    GROUP BY p.id, p.nickname, p.avatar_url, p.connected_at, p.disconnected_at, p.is_active
    ORDER BY bidCount DESC;
END$$
DELIMITER ;
