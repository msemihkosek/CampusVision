from __future__ import annotations

import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional, Tuple

from app.models import StaffActionLog, VisionResult


class Database:
    def __init__(self, db_path: Path):
        self.db_path = db_path
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self.init_db()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        conn.row_factory = sqlite3.Row
        return conn

    def init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS vision_cache (
                    image_sha256 TEXT NOT NULL,
                    zone TEXT NOT NULL,
                    engine TEXT NOT NULL,
                    result_json TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    PRIMARY KEY (image_sha256, zone)
                )
                """
            )
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS staff_action_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    table_id TEXT NOT NULL,
                    zone TEXT NOT NULL,
                    action_label TEXT NOT NULL,
                    unattended_minutes REAL NOT NULL,
                    detected_items_json TEXT NOT NULL,
                    sim_time TEXT NOT NULL,
                    created_at TEXT NOT NULL
                )
                """
            )
            conn.commit()

    def get_cached_vision(self, image_sha256: str, zone: str) -> Optional[Tuple[VisionResult, str]]:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT engine, result_json FROM vision_cache WHERE image_sha256 = ? AND zone = ?",
                (image_sha256, zone),
            ).fetchone()
            if not row:
                return None
            data = json.loads(row["result_json"])
            return VisionResult.model_validate(data), str(row["engine"])

    def set_cached_vision(self, image_sha256: str, zone: str, engine: str, result: VisionResult) -> None:
        now = datetime.now(timezone.utc).isoformat()
        payload = result.model_dump_json()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO vision_cache (image_sha256, zone, engine, result_json, created_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (image_sha256, zone, engine, payload, now),
            )
            conn.commit()

    def count_cached_vision(self) -> int:
        with self._connect() as conn:
            row = conn.execute("SELECT COUNT(*) AS cnt FROM vision_cache").fetchone()
            return int(row["cnt"]) if row else 0

    def insert_staff_log(
        self,
        table_id: str,
        zone: str,
        action_label: str,
        unattended_minutes: float,
        detected_items: List[str],
        sim_time: str,
    ) -> StaffActionLog:
        now = datetime.now(timezone.utc).isoformat()
        items_json = json.dumps(detected_items, ensure_ascii=False)
        with self._connect() as conn:
            cursor = conn.execute(
                """
                INSERT INTO staff_action_logs
                    (table_id, zone, action_label, unattended_minutes, detected_items_json, sim_time, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (table_id, zone, action_label, round(unattended_minutes, 1), items_json, sim_time, now),
            )
            conn.commit()
            log_id = int(cursor.lastrowid)
        return StaffActionLog(
            id=log_id,
            table_id=table_id,
            zone=zone,
            action_label=action_label,
            unattended_minutes=round(unattended_minutes, 1),
            detected_items=detected_items,
            sim_time=sim_time,
            created_at=now,
        )

    def list_staff_logs(self, zone: Optional[str] = None, limit: int = 50) -> List[StaffActionLog]:
        with self._connect() as conn:
            if zone and zone != "all":
                rows = conn.execute(
                    """
                    SELECT * FROM staff_action_logs
                    WHERE zone = ?
                    ORDER BY id DESC
                    LIMIT ?
                    """,
                    (zone, limit),
                ).fetchall()
            else:
                rows = conn.execute(
                    """
                    SELECT * FROM staff_action_logs
                    ORDER BY id DESC
                    LIMIT ?
                    """,
                    (limit,),
                ).fetchall()
        logs: List[StaffActionLog] = []
        for row in rows:
            logs.append(
                StaffActionLog(
                    id=int(row["id"]),
                    table_id=str(row["table_id"]),
                    zone=str(row["zone"]),
                    action_label=str(row["action_label"]),
                    unattended_minutes=float(row["unattended_minutes"]),
                    detected_items=json.loads(row["detected_items_json"]),
                    sim_time=str(row["sim_time"]),
                    created_at=str(row["created_at"]),
                )
            )
        return logs
