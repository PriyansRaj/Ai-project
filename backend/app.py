from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional, Tuple
import heapq
import math
from copy import deepcopy
from datetime import datetime
from fastapi.middleware.cors import CORSMiddleware




app = FastAPI(title="Indoor Navigation AI Backend (Demo)")



# Allow React frontend (http://localhost:3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or ["*"] for testing
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# -----------------------
# Map / Graph definition
# -----------------------
# Simple sample indoor graph. Nodes represent places/waypoints.
# Edges have attributes for distance (meters), type (corridor/stairs/elevator),
# name (for announcements), width (m), crowd_level (0-1).
#
# This is a toy example — extend with your building map or DB.
NODES = {
    "Entrance": {"coord": (0, 0)},
    "Lobby": {"coord": (10, 0)},
    "Corridor A1": {"coord": (30, 0)},
    "Corridor A2": {"coord": (50, 0)},
    "Elevator 1": {"coord": (50, 10)},
    "Stairs 1": {"coord": (50, -10)},
    "Library": {"coord": (70, 0)},
    "Cafeteria": {"coord": (30, 20)},
    "Room 101": {"coord": (70, 10)},
    "Room 102": {"coord": (70, -10)},
    "Exit": {"coord": (-10, 0)}
}

# adjacency: node -> list of (neighbor, attrs)
GRAPH = {
    "Entrance": [
        ("Lobby", {"distance": 10, "type": "corridor", "name": "Main Lobby Corridor", "width": 3.0, "crowd": 0.2}),
        ("Exit", {"distance": 10, "type": "corridor", "name": "Side Exit Path", "width": 2.0, "crowd": 0.1})
    ],
    "Lobby": [
        ("Entrance", {"distance": 10, "type": "corridor", "name": "Main Lobby Corridor", "width": 3.0, "crowd": 0.2}),
        ("Corridor A1", {"distance": 20, "type": "corridor", "name": "Corridor A1", "width": 2.5, "crowd": 0.3}),
        ("Cafeteria", {"distance": 22, "type": "corridor", "name": "To Cafeteria", "width": 3.0, "crowd": 0.6})
    ],
    "Corridor A1": [
        ("Lobby", {"distance": 20, "type": "corridor", "name": "Corridor A1", "width": 2.5, "crowd": 0.3}),
        ("Corridor A2", {"distance": 20, "type": "corridor", "name": "Corridor A2", "width": 2.0, "crowd": 0.4}),
        ("Elevator 1", {"distance": 22, "type": "corridor", "name": "To Elevator", "width": 2.0, "crowd": 0.2})
    ],
    "Corridor A2": [
        ("Corridor A1", {"distance": 20, "type": "corridor", "name": "Corridor A2", "width": 2.0, "crowd": 0.4}),
        ("Library", {"distance": 20, "type": "corridor", "name": "Corridor to Library", "width": 2.5, "crowd": 0.1}),
        ("Stairs 1", {"distance": 5, "type": "stairs", "name": "Stairs to Lower Wing", "width": 1.2, "crowd": 0.2})
    ],
    "Elevator 1": [
        ("Corridor A1", {"distance": 22, "type": "corridor", "name": "To Corridor A1", "width": 2.0, "crowd": 0.2}),
        ("Room 101", {"distance": 15, "type": "corridor", "name": "Elevator to Room 101", "width": 1.8, "crowd": 0.1})
    ],
    "Stairs 1": [
        ("Corridor A2", {"distance": 5, "type": "stairs", "name": "Stairs to Corridor A2", "width": 1.2, "crowd": 0.2}),
        ("Room 102", {"distance": 15, "type": "corridor", "name": "From Stairs to Room 102", "width": 1.4, "crowd": 0.4})
    ],
    "Library": [
        ("Corridor A2", {"distance": 20, "type": "corridor", "name": "Library Corridor", "width": 2.5, "crowd": 0.1}),
        ("Room 101", {"distance": 12, "type": "corridor", "name": "Library to Room 101", "width": 2.0, "crowd": 0.05})
    ],
    "Cafeteria": [
        ("Lobby", {"distance": 22, "type": "corridor", "name": "Cafeteria Path", "width": 3.0, "crowd": 0.7})
    ],
    "Room 101": [
        ("Elevator 1", {"distance": 15, "type": "corridor", "name": "Room 101 Corridor", "width": 1.8, "crowd": 0.1}),
        ("Library", {"distance": 12, "type": "corridor", "name": "Library to Room 101", "width": 2.0, "crowd": 0.05})
    ],
    "Room 102": [
        ("Stairs 1", {"distance": 15, "type": "corridor", "name": "Room 102 Corridor", "width": 1.4, "crowd": 0.4})
    ],
    "Exit": [
        ("Entrance", {"distance": 10, "type": "corridor", "name": "Side Exit Path", "width": 2.0, "crowd": 0.1})
    ]
}

# -----------------------
# Request/Response models
# -----------------------
class Preferences(BaseModel):
    avoid_stairs: Optional[bool] = False
    prefer_elevator: Optional[bool] = False
    minimize_distance: Optional[bool] = True
    minimize_turns: Optional[bool] = False
    max_steps: Optional[int] = 1000

class ContextModel(BaseModel):
    time: Optional[str] = None
    crowd_aware: Optional[bool] = True

class NavigateRequest(BaseModel):
    start: str
    end: str
    preferences: Optional[Preferences] = Preferences()
    context: Optional[ContextModel] = ContextModel()
    selected_alternative: Optional[str] = None

# -----------------------
# Utility functions
# -----------------------
def heuristic(node_a: str, node_b: str) -> float:
    xa, ya = NODES[node_a]["coord"]
    xb, yb = NODES[node_b]["coord"]
    return math.hypot(xa - xb, ya - yb)  # Euclidean

def reconstruct_path(came_from: dict, current: str) -> List[str]:
    path = [current]
    while current in came_from:
        current = came_from[current]
        path.append(current)
    path.reverse()
    return path

def astar_multi_candidates(start: str, end: str, k_candidates: int = 4) -> List[List[str]]:
    """
    A* that attempts to produce multiple candidate paths by temporarily
    penalizing used edges after discovery — simple diversification.
    Returns up to k_candidates paths (list of node lists).
    """
    candidates = []
    # copy graph distances for edge-penalty scheme
    base_graph = deepcopy(GRAPH)

    for attempt in range(k_candidates):
        # standard A*
        open_heap = []
        heapq.heappush(open_heap, (heuristic(start, end), 0.0, start))
        gscore = {start: 0.0}
        came_from = {}
        closed = set()
        found = False

        while open_heap:
            f, g, node = heapq.heappop(open_heap)
            if node == end:
                path = reconstruct_path(came_from, node)
                candidates.append(path)
                found = True
                break

            if node in closed:
                continue
            closed.add(node)

            for neighbor, attrs in base_graph.get(node, []):
                tentative_g = g + attrs["distance"]
                if tentative_g < gscore.get(neighbor, float("inf")):
                    gscore[neighbor] = tentative_g
                    came_from[neighbor] = node
                    heapq.heappush(open_heap, (tentative_g + heuristic(neighbor, end), tentative_g, neighbor))

        if not found:
            break

        # Simple diversification: penalize the edges used in the found path so next attempt may choose alternate
        for i in range(len(candidates[-1]) - 1):
            a = candidates[-1][i]
            b = candidates[-1][i+1]
            # find edge in base_graph and bump its 'distance' slightly
            for idx, (nb, attrs) in enumerate(base_graph[a]):
                if nb == b:
                    base_graph[a][idx] = (nb, dict(attrs, distance=attrs["distance"] * 1.5))
            for idx, (nb, attrs) in enumerate(base_graph[b]):
                if nb == a:
                    base_graph[b][idx] = (nb, dict(attrs, distance=attrs["distance"] * 1.5))
    return candidates

def route_metrics(path: List[str]) -> Dict[str, Any]:
    dist = 0.0
    turns = 0
    stairs_used = 0
    prev_dir = None
    for i in range(len(path)-1):
        a = path[i]
        b = path[i+1]
        # find edge
        attrs = next((e[1] for e in GRAPH[a] if e[0] == b), None)
        if not attrs:
            continue
        dist += attrs["distance"]
        if attrs["type"] == "stairs":
            stairs_used += 1
        # direction crude: vector between coords
        xa, ya = NODES[a]["coord"]
        xb, yb = NODES[b]["coord"]
        dx, dy = xb-xa, yb-ya
        ang = math.atan2(dy, dx)
        dir_bucket = round(ang, 1)  # crude turn detection
        if prev_dir is not None and dir_bucket != prev_dir:
            turns += 1
        prev_dir = dir_bucket
    return {"distance_m": round(dist, 2), "estimated_time_s": int(dist / 1.2), "turns": turns, "stairs_used": stairs_used}

def path_to_instructions(path: List[str]) -> List[str]:
    """Convert node path to human-like steps. Very simple templating."""
    if not path or len(path) == 0:
        return []
    steps = [f"Start at {path[0]}"]
    for i in range(len(path)-1):
        a = path[i]
        b = path[i+1]
        attrs = next((e[1] for e in GRAPH[a] if e[0] == b), {})
        dist = attrs.get("distance", 0)
        typ = attrs.get("type", "corridor")
        name = attrs.get("name", "")
        if typ == "stairs":
            steps.append(f"Take the stairs ({name}) for {dist} meters to {b}")
        elif typ == "elevator":
            steps.append(f"Take the elevator ({name}) to {b}")
        else:
            steps.append(f"Walk {int(dist)} meters along {name} to {b}")
    steps.append(f"Arrived at {path[-1]}")
    return steps

# -----------------------
# CSP Filtering
# -----------------------
def csp_filter(paths: List[List[str]], prefs: Preferences) -> List[List[str]]:
    """Filter out paths that violate hard constraints and score soft constraints later."""
    valid = []
    for p in paths:
        metrics = route_metrics(p)
        # hard constraints
        if prefs.avoid_stairs and metrics.get("stairs_used", 0) > 0:
            continue
        if len(p)-1 > prefs.max_steps:
            continue
        # other potential hard constraints could go here
        valid.append(p)
    return valid

# -----------------------
# Simple Game Theory / Utility
# -----------------------
def utility_score(path: List[str], prefs: Preferences, context: ContextModel) -> float:
    """Return a utility score (0..1) higher is better. Weighted sum of objectives."""
    m = route_metrics(path)
    # objectives: distance (lower better), turns (lower better), crowd (lower better), prefer_elevator reward
    # Normalize roughly by constants (for demo only)
    dist = m["distance_m"]
    turns = m["turns"]
    # crowd estimate: average crowd on path
    crowd_vals = []
    for i in range(len(path)-1):
        a = path[i]; b = path[i+1]
        attrs = next((e[1] for e in GRAPH[a] if e[0] == b), {})
        crowd_vals.append(attrs.get("crowd", 0.3))
    avg_crowd = sum(crowd_vals)/len(crowd_vals) if crowd_vals else 0.0

    # baseline transforms -> lower is better
    # weights determined by preferences (simple)
    w_dist = 0.5 if prefs.minimize_distance else 0.2
    w_turns = 0.2 if prefs.minimize_turns else 0.1
    w_crowd = 0.2 if context.crowd_aware else 0.05
    w_elev = 0.1 if prefs.prefer_elevator else 0.0

    # score components (map to 0..1)
    dist_score = 1.0 / (1.0 + dist/30.0)    # rough: 30m scale
    turns_score = 1.0 / (1.0 + turns/3.0)
    crowd_score = 1.0 - avg_crowd
    elevator_bonus = 0.0
    if prefs.prefer_elevator:
        # give small bonus if path uses elevator
        if any(next((e[1] for e in GRAPH[a] if e[0] == b), {}).get("type") == "elevator" for a,b in zip(path, path[1:])):
            elevator_bonus = 0.15

    score = (w_dist*dist_score + w_turns*turns_score + w_crowd*crowd_score + w_elev*elevator_bonus)
    # normalize by possible weight sum
    max_w = w_dist + w_turns + w_crowd + w_elev
    if max_w == 0:
        return 0.0
    final = score / max_w
    # clamp 0..1
    return max(0.0, min(1.0, final))

# -----------------------
# API Endpoint
# -----------------------
@app.post("/navigate")
def navigate(req: NavigateRequest):
    start = req.start
    end = req.end
    prefs = req.preferences or Preferences()
    context = req.context or ContextModel(time=datetime.now().isoformat(), crowd_aware=True)

    if start not in NODES or end not in NODES:
        raise HTTPException(status_code=400, detail="Unknown start or end node")

    # 1) Candidate generation via A* (multiple candidates)
    candidate_paths = astar_multi_candidates(start, end, k_candidates=6)
    if not candidate_paths:
        return {"chosen_route": None, "alternatives": [], "explanation": "No path found"}

    # 2) CSP filtering (hard constraints)
    filtered = csp_filter(candidate_paths, prefs)

    # If all filtered out and prefs had hard constraints, fallback to original with note
    explanation = ""
    if not filtered and candidate_paths:
        # fallback: relax hard constraints (we'll still expose that a constraint was violated)
        filtered = candidate_paths
        explanation += "All candidate routes violated CSP hard constraints; relaxing constraints to show options. "

    # 3) Score with simple multi-objective utility (game-theory style)
    scored = []
    for p in filtered:
        u = utility_score(p, prefs, context)
        scored.append((u, p))

    # sort by utility desc
    scored.sort(key=lambda x: x[0], reverse=True)

    # Build response: chosen route + top alternatives
    chosen_u, chosen_path = scored[0]
    chosen_steps = path_to_instructions(chosen_path)
    chosen_metrics = route_metrics(chosen_path)
    explanation += f"A* generated {len(candidate_paths)} candidate(s). CSP filtered to {len(filtered)}. Utility selected the route maximizing accessibility/distance tradeoff."

    # Compose alternatives (exclude chosen)
    alternatives = []
    for u, p in scored[1:4]:
        alternatives.append({
            "label": f"Alternative (utility={round(u,2)})",
            "steps": path_to_instructions(p),
            "metrics": route_metrics(p),
            "utility": round(u, 3)
        })

    response = {
        "chosen_route": {
            "steps": chosen_steps,
            "metrics": chosen_metrics,
            "explanation": explanation,
            "utility": round(chosen_u, 3)
        },
        "alternatives": alternatives
    }
    return response

# Simple health
@app.get("/places")
def places():
    return {"places": list(NODES.keys())}
