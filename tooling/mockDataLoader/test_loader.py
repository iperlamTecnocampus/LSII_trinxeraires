import json
import tempfile
import unittest
from pathlib import Path

import loader


class LoaderHelpersTest(unittest.TestCase):
    def test_like_counts_are_capped_and_negative_values_become_zero(self):
        self.assertEqual(loader.bounded_like_count(193000, 50), 50)
        self.assertEqual(loader.bounded_like_count(-2, 50), 0)
        self.assertEqual(loader.bounded_like_count("7", 50), 7)
        self.assertEqual(loader.bounded_like_count("not-a-count", 50), 0)

    def test_mock_usernames_are_stable_and_fit_database_limit(self):
        first = loader.account_username("commenter", "same author")
        second = loader.account_username("commenter", "same author")
        other = loader.account_username("commenter", "other author")
        self.assertEqual(first, second)
        self.assertNotEqual(first, other)
        self.assertLessEqual(len(first), 50)

    def test_deterministic_users_are_unique_and_exclude_owner(self):
        accounts = [f"mock_user_{i}" for i in range(10)]
        first = loader.deterministic_users(accounts, 5, "seed", {"mock_user_0"})
        second = loader.deterministic_users(accounts, 5, "seed", {"mock_user_0"})
        self.assertEqual(first, second)
        self.assertEqual(len(set(first)), 5)
        self.assertNotIn("mock_user_0", first)

    def test_manifest_accepts_complete_video_triplet(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "0.mp4").write_bytes(b"mp4")
            (root / "0.webp").write_bytes(b"webp")
            (root / "0.json").write_text(
                json.dumps(
                    {
                        "id": 0,
                        "title": "Example",
                        "user": "Channel",
                        "meta": {
                            "description": "Description",
                            "categories": ["Music"],
                            "comments": [],
                        },
                    }
                ),
                encoding="utf-8",
            )

            videos = loader.load_manifest(root)

            self.assertEqual(len(videos), 1)
            self.assertEqual(videos[0]["_source_id"], "0")
            self.assertEqual(videos[0]["title"], "Example")

    def test_manifest_rejects_missing_media_file(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / "0.mp4").write_bytes(b"mp4")
            (root / "0.json").write_text(
                json.dumps(
                    {
                        "id": 0,
                        "title": "Example",
                        "meta": {
                            "description": "",
                            "categories": [],
                            "comments": [],
                        },
                    }
                ),
                encoding="utf-8",
            )
            with self.assertRaises(loader.ImportError):
                loader.load_manifest(root)


if __name__ == "__main__":
    unittest.main()
