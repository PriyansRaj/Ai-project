from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional, Tuple
import heapq
import math
from copy import deepcopy
from datetime import datetime
from fastapi.middleware.cors import CORSMiddleware
import random

app = FastAPI(title="Indoor Navigation AI Backend (Enhanced)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5173",  # if using Vite
        "http://127.0.0.1:5173",
        "http://localhost:5173/",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# -----------------------
# Enhanced Map Definition
# -----------------------
NODES = {
    "Entrance": {"coord": (0, 0), "type": "entry", "landmarks": ["Main Door", "Security Desk"]},
    "Lobby": {"coord": (10, 0), "type": "hall", "landmarks": ["Reception", "Information Board"]},
    "Corridor A1": {"coord": (30, 0), "type": "corridor", "landmarks": ["Fire Extinguisher"]},
    "Corridor A2": {"coord": (50, 0), "type": "corridor", "landmarks": ["Water Cooler"]},
    "Elevator 1": {"coord": (50, 10), "type": "elevator", "landmarks": ["Elevator Button Panel"]},
    "Stairs 1": {"coord": (50, -10), "type": "stairs", "landmarks": ["Handrail Start"]},
    "Library": {"coord": (70, 0), "type": "room", "landmarks": ["Library Entrance", "Book Return"]},
    "Cafeteria": {"coord": (30, 20), "type": "room", "landmarks": ["Food Counter", "Seating Area"]},
    "Room 101": {"coord": (70, 10), "type": "room", "landmarks": ["Room 101 Door"]},
    "Room 102": {"coord": (70, -10), "type": "room", "landmarks": ["Room 102 Door"]},
    "Exit": {"coord": (-10, 0), "type": "exit", "landmarks": ["Side Exit Door"]}
}

GRAPH = {
    "Entrance": [
        ("Lobby", {"distance": 10, "type": "corridor", "name": "Main Lobby Corridor", 
                   "width": 3.0, "crowd": 0.2, "surface": "smooth", "lighting": 0.9}),
        ("Exit", {"distance": 10, "type": "corridor", "name": "Side Exit Path", 
                  "width": 2.0, "crowd": 0.1, "surface": "smooth", "lighting": 0.7})
    ],
    "Lobby": [
        ("Entrance", {"distance": 10, "type": "corridor", "name": "Main Lobby Corridor", 
                      "width": 3.0, "crowd": 0.2, "surface": "smooth", "lighting": 0.9}),
        ("Corridor A1", {"distance": 20, "type": "corridor", "name": "Corridor A1", 
                         "width": 2.5, "crowd": 0.3, "surface": "smooth", "lighting": 0.8}),
        ("Cafeteria", {"distance": 22, "type": "corridor", "name": "To Cafeteria", 
                       "width": 3.0, "crowd": 0.6, "surface": "smooth", "lighting": 0.85})
    ],
    "Corridor A1": [
        ("Lobby", {"distance": 20, "type": "corridor", "name": "Corridor A1", 
                   "width": 2.5, "crowd": 0.3, "surface": "smooth", "lighting": 0.8}),
        ("Corridor A2", {"distance": 20, "type": "corridor", "name": "Corridor A2", 
                         "width": 2.0, "crowd": 0.4, "surface": "smooth", "lighting": 0.75}),
        ("Elevator 1", {"distance": 22, "type": "corridor", "name": "To Elevator", 
                        "width": 2.0, "crowd": 0.2, "surface": "smooth", "lighting": 0.8})
    ],
    "Corridor A2": [
        ("Corridor A1", {"distance": 20, "type": "corridor", "name": "Corridor A2", 
                         "width": 2.0, "crowd": 0.4, "surface": "smooth", "lighting": 0.75}),
        ("Library", {"distance": 20, "type": "corridor", "name": "Corridor to Library", 
                     "width": 2.5, "crowd": 0.1, "surface": "smooth", "lighting": 0.85}),
        ("Stairs 1", {"distance": 5, "type": "stairs", "name": "Stairs to Lower Wing", 
                      "width": 1.2, "crowd": 0.2, "surface": "steps", "lighting": 0.7})
    ],
    "Elevator 1": [
        ("Corridor A1", {"distance": 22, "type": "corridor", "name": "To Corridor A1", 
                         "width": 2.0, "crowd": 0.2, "surface": "smooth", "lighting": 0.8}),
        ("Room 101", {"distance": 15, "type": "corridor", "name": "Elevator to Room 101", 
                      "width": 1.8, "crowd": 0.1, "surface": "smooth", "lighting": 0.8})
    ],
    "Stairs 1": [
        ("Corridor A2", {"distance": 5, "type": "stairs", "name": "Stairs to Corridor A2", 
                         "width": 1.2, "crowd": 0.2, "surface": "steps", "lighting": 0.7}),
        ("Room 102", {"distance": 15, "type": "corridor", "name": "From Stairs to Room 102", 
                      "width": 1.4, "crowd": 0.4, "surface": "smooth", "lighting": 0.75})
    ],
    "Library": [
        ("Corridor A2", {"distance": 20, "type": "corridor", "name": "Library Corridor", 
                         "width": 2.5, "crowd": 0.1, "surface": "smooth", "lighting": 0.85}),
        ("Room 101", {"distance": 12, "type": "corridor", "name": "Library to Room 101", 
                      "width": 2.0, "crowd": 0.05, "surface": "smooth", "lighting": 0.9})
    ],
    "Cafeteria": [
        ("Lobby", {"distance": 22, "type": "corridor", "name": "Cafeteria Path", 
                   "width": 3.0, "crowd": 0.7, "surface": "smooth", "lighting": 0.85})
    ],
    "Room 101": [
        ("Elevator 1", {"distance": 15, "type": "corridor", "name": "Room 101 Corridor", 
                        "width": 1.8, "crowd": 0.1, "surface": "smooth", "lighting": 0.8}),
        ("Library", {"distance": 12, "type": "corridor", "name": "Library to Room 101", 
                     "width": 2.0, "crowd": 0.05, "surface": "smooth", "lighting": 0.9})
    ],
    "Room 102": [
        ("Stairs 1", {"distance": 15, "type": "corridor", "name": "Room 102 Corridor", 
                      "width": 1.4, "crowd": 0.4, "surface": "smooth", "lighting": 0.75})
    ],
    "Exit": [
        ("Entrance", {"distance": 10, "type": "corridor", "name": "Side Exit Path", 
                      "width": 2.0, "crowd": 0.1, "surface": "smooth", "lighting": 0.7})
    ]
}

# -----------------------
# Request/Response Models
# -----------------------
class Preferences(BaseModel):
    avoid_stairs: Optional[bool] = False
    prefer_elevator: Optional[bool] = False
    minimize_distance: Optional[bool] = True
    minimize_turns: Optional[bool] = False
    avoid_crowds: Optional[bool] = True
    prefer_wide_paths: Optional[bool] = True
    max_steps: Optional[int] = 1000
    walking_speed: Optional[float] = 1.2  # meters per second
    
class ContextModel(BaseModel):
    time: Optional[str] = None
    crowd_aware: Optional[bool] = True
    emergency: Optional[bool] = False
    weather_condition: Optional[str] = "normal"  # for outdoor portions

class NavigateRequest(BaseModel):
    start: str
    end: str
    preferences: Optional[Preferences] = Preferences()
    context: Optional[ContextModel] = ContextModel()
    selected_alternative: Optional[str] = None

# -----------------------
# Enhanced Heuristics
# -----------------------
def manhattan_distance(node_a: str, node_b: str) -> float:
    """Manhattan distance for grid-like indoor spaces"""
    xa, ya = NODES[node_a]["coord"]
    xb, yb = NODES[node_b]["coord"]
    return abs(xa - xb) + abs(ya - yb)

def euclidean_heuristic(node_a: str, node_b: str) -> float:
    """Euclidean distance - admissible heuristic"""
    xa, ya = NODES[node_a]["coord"]
    xb, yb = NODES[node_b]["coord"]
    return math.hypot(xa - xb, ya - yb)

def adaptive_heuristic(node_a: str, node_b: str, prefs: Preferences) -> float:
    """Adaptive heuristic based on preferences"""
    base = euclidean_heuristic(node_a, node_b)
    
    # Adjust based on node types
    if prefs.avoid_stairs and NODES[node_a].get("type") == "stairs":
        base *= 1.5
    if prefs.prefer_elevator and NODES[node_a].get("type") == "elevator":
        base *= 0.8
        
    return base

# -----------------------
# Enhanced A* with Multiple Strategies
# -----------------------
def reconstruct_path(came_from: dict, current: str) -> List[str]:
    path = [current]
    while current in came_from:
        current = came_from[current]
        path.append(current)
    path.reverse()
    return path

def weighted_astar(start: str, end: str, prefs: Preferences, weight: float = 1.0) -> Optional[List[str]]:
    """
    Weighted A* - allows trading optimality for speed
    weight > 1: faster but less optimal (greedy)
    weight = 1: optimal A*
    """
    open_heap = []
    heapq.heappush(open_heap, (weight * adaptive_heuristic(start, end, prefs), 0.0, start))
    gscore = {start: 0.0}
    came_from = {}
    closed = set()

    while open_heap:
        f, g, node = heapq.heappop(open_heap)
        
        if node == end:
            return reconstruct_path(came_from, node)

        if node in closed:
            continue
        closed.add(node)

        for neighbor, attrs in GRAPH.get(node, []):
            # Calculate edge cost considering multiple factors
            edge_cost = calculate_edge_cost(attrs, prefs)
            tentative_g = g + edge_cost
            
            if tentative_g < gscore.get(neighbor, float("inf")):
                gscore[neighbor] = tentative_g
                came_from[neighbor] = node
                h = adaptive_heuristic(neighbor, end, prefs)
                heapq.heappush(open_heap, (tentative_g + weight * h, tentative_g, neighbor))

    return None

def calculate_edge_cost(attrs: Dict[str, Any], prefs: Preferences) -> float:
    """Calculate dynamic edge cost based on multiple factors"""
    base_cost = attrs["distance"]
    
    # Factor in crowd levels
    if prefs.avoid_crowds:
        crowd_penalty = attrs.get("crowd", 0) * 10
        base_cost += crowd_penalty
    
    # Factor in path width (narrower = harder for visually impaired)
    if prefs.prefer_wide_paths:
        width = attrs.get("width", 2.0)
        if width < 1.5:
            base_cost *= 1.3
    
    # Heavy penalty for stairs if avoiding
    if prefs.avoid_stairs and attrs.get("type") == "stairs":
        base_cost *= 5.0
    
    # Bonus for elevators if preferred
    if prefs.prefer_elevator and attrs.get("type") == "elevator":
        base_cost *= 0.5
    
    # Lighting factor (important for partially sighted users)
    lighting = attrs.get("lighting", 0.8)
    if lighting < 0.6:
        base_cost *= 1.2
    
    return base_cost

def bidirectional_astar(start: str, end: str, prefs: Preferences) -> Optional[List[str]]:
    """
    Bidirectional A* - searches from both start and end
    More efficient for long paths
    """
    # Forward search
    forward_open = []
    heapq.heappush(forward_open, (adaptive_heuristic(start, end, prefs), 0.0, start))
    forward_gscore = {start: 0.0}
    forward_came_from = {}
    forward_closed = set()
    
    # Backward search
    backward_open = []
    heapq.heappush(backward_open, (adaptive_heuristic(end, start, prefs), 0.0, end))
    backward_gscore = {end: 0.0}
    backward_came_from = {}
    backward_closed = set()
    
    best_path_cost = float('inf')
    meeting_point = None
    
    iterations = 0
    max_iterations = 1000
    
    while forward_open and backward_open and iterations < max_iterations:
        iterations += 1
        
        # Forward step
        if forward_open:
            f, g, node = heapq.heappop(forward_open)
            
            if node in backward_closed:
                # Potential meeting point
                path_cost = g + backward_gscore.get(node, float('inf'))
                if path_cost < best_path_cost:
                    best_path_cost = path_cost
                    meeting_point = node
            
            if node not in forward_closed:
                forward_closed.add(node)
                
                for neighbor, attrs in GRAPH.get(node, []):
                    edge_cost = calculate_edge_cost(attrs, prefs)
                    tentative_g = g + edge_cost
                    
                    if tentative_g < forward_gscore.get(neighbor, float("inf")):
                        forward_gscore[neighbor] = tentative_g
                        forward_came_from[neighbor] = node
                        h = adaptive_heuristic(neighbor, end, prefs)
                        heapq.heappush(forward_open, (tentative_g + h, tentative_g, neighbor))
        
        # Backward step
        if backward_open:
            f, g, node = heapq.heappop(backward_open)
            
            if node in forward_closed:
                path_cost = g + forward_gscore.get(node, float('inf'))
                if path_cost < best_path_cost:
                    best_path_cost = path_cost
                    meeting_point = node
            
            if node not in backward_closed:
                backward_closed.add(node)
                
                for neighbor, attrs in GRAPH.get(node, []):
                    edge_cost = calculate_edge_cost(attrs, prefs)
                    tentative_g = g + edge_cost
                    
                    if tentative_g < backward_gscore.get(neighbor, float("inf")):
                        backward_gscore[neighbor] = tentative_g
                        backward_came_from[neighbor] = node
                        h = adaptive_heuristic(neighbor, start, prefs)
                        heapq.heappush(backward_open, (tentative_g + h, tentative_g, neighbor))
    
    if meeting_point:
        # Reconstruct path
        forward_path = reconstruct_path(forward_came_from, meeting_point)
        backward_path = reconstruct_path(backward_came_from, meeting_point)
        backward_path.reverse()
        return forward_path[:-1] + backward_path
    
    return None

def k_shortest_paths(start: str, end: str, prefs: Preferences, k: int = 5) -> List[List[str]]:
    """
    Generate K diverse shortest paths using Yen's algorithm variation
    Provides multiple alternatives
    """
    if k <= 0:
        return []
    
    # First path using standard A*
    first_path = weighted_astar(start, end, prefs)
    if not first_path:
        return []
    
    paths = [first_path]
    potential_paths = []
    
    for path_idx in range(k - 1):
        if path_idx >= len(paths):
            break
            
        current_path = paths[path_idx]
        
        # Try removing each edge and finding alternative
        for i in range(len(current_path) - 1):
            spur_node = current_path[i]
            root_path = current_path[:i + 1]
            
            # Create a temporary copy of the graph
            temp_graph = deepcopy(GRAPH)
            
            for prev_path in paths:
                if len(prev_path) > i and prev_path[:i + 1] == root_path:
                    if i + 1 < len(prev_path):
                        node_to_remove = prev_path[i + 1]
                        # Remove from temp graph
                        if spur_node in temp_graph:
                            temp_graph[spur_node] = [
                                edge for edge in temp_graph[spur_node] 
                                if edge[0] != node_to_remove
                            ]
            
            # Find spur path with modified graph - use temp_graph directly
            # We'll temporarily replace the global GRAPH
            original_graph = GRAPH.copy()
            
            try:
                # Use the temp_graph for pathfinding
                # Instead of modifying global GRAPH, pass it as parameter
                # But weighted_astar uses global GRAPH, so we need a workaround
                
                # Create a modified version of weighted_astar that uses temp_graph
                spur_path = weighted_astar_with_graph(spur_node, end, prefs, temp_graph)
                
                if spur_path:
                    total_path = root_path[:-1] + spur_path
                    if total_path not in paths and total_path not in [p[1] for p in potential_paths]:
                        # Calculate cost using temp_graph
                        path_cost = 0
                        for j in range(len(total_path) - 1):
                            edge_attrs = next((e[1] for e in temp_graph.get(total_path[j], []) 
                                             if e[0] == total_path[j+1]), None)
                            if edge_attrs:
                                path_cost += calculate_edge_cost(edge_attrs, prefs)
                        
                        heapq.heappush(potential_paths, (path_cost, total_path))
            except:
                pass  # If path finding fails, continue
        
        if not potential_paths:
            break
        
        # Add best potential path
        _, best_path = heapq.heappop(potential_paths)
        paths.append(best_path)
    
    return paths
# -----------------------
# Enhanced Route Metrics
# -----------------------
def route_metrics(path: List[str], prefs: Preferences) -> Dict[str, Any]:
    """Calculate comprehensive route metrics"""
    dist = 0.0
    turns = 0
    stairs_count = 0
    elevator_count = 0
    prev_dir = None
    total_crowd = 0.0
    min_width = float('inf')
    avg_lighting = 0.0
    
    for i in range(len(path)-1):
        a = path[i]
        b = path[i+1]
        attrs = next((e[1] for e in GRAPH[a] if e[0] == b), {})
        
        if not attrs:
            continue
        
        dist += attrs["distance"]
        total_crowd += attrs.get("crowd", 0)
        min_width = min(min_width, attrs.get("width", 2.0))
        avg_lighting += attrs.get("lighting", 0.8)
        
        if attrs.get("type") == "stairs":
            stairs_count += 1
        elif attrs.get("type") == "elevator":
            elevator_count += 1
        
        # Calculate turns
        xa, ya = NODES[a]["coord"]
        xb, yb = NODES[b]["coord"]
        dx, dy = xb-xa, yb-ya
        ang = math.atan2(dy, dx)
        dir_bucket = round(ang, 1)
        
        if prev_dir is not None and abs(dir_bucket - prev_dir) > 0.3:
            turns += 1
        prev_dir = dir_bucket
    
    avg_crowd = total_crowd / (len(path) - 1) if len(path) > 1 else 0
    avg_lighting = avg_lighting / (len(path) - 1) if len(path) > 1 else 0.8
    
    return {
        "distance_m": round(dist, 2),
        "estimated_time_s": int(dist / prefs.walking_speed),
        "turns": turns,
        "stairs_used": stairs_count,
        "elevators_used": elevator_count,
        "avg_crowd_level": round(avg_crowd, 2),
        "min_width_m": round(min_width, 2),
        "avg_lighting": round(avg_lighting, 2),
        "accessibility_score": calculate_accessibility_score(path, prefs)
    }

def calculate_accessibility_score(path: List[str], prefs: Preferences) -> float:
    """
    Calculate accessibility score (0-100)
    Higher is more accessible for visually impaired users
    """
    score = 100.0
    
    for i in range(len(path)-1):
        a = path[i]
        b = path[i+1]
        attrs = next((e[1] for e in GRAPH[a] if e[0] == b), {})
        
        # Penalties
        if attrs.get("type") == "stairs":
            score -= 15
        if attrs.get("crowd", 0) > 0.5:
            score -= 10 * attrs.get("crowd", 0)
        if attrs.get("width", 2.0) < 1.5:
            score -= 10
        if attrs.get("lighting", 0.8) < 0.6:
            score -= 5
        
        # Bonuses
        if attrs.get("type") == "elevator":
            score += 5
        if attrs.get("width", 2.0) > 2.5:
            score += 3
    
    return max(0.0, min(100.0, score))

# -----------------------
# Enhanced Voice Instructions
# -----------------------
def path_to_instructions(path: List[str], prefs: Preferences) -> List[Dict[str, Any]]:
    """
    Convert path to detailed voice instructions with landmarks
    """
    if not path or len(path) == 0:
        return []
    
    instructions = []
    
    # Starting instruction
    start_landmarks = NODES[path[0]].get("landmarks", [])
    start_instruction = {
        "step": 0,
        "action": "start",
        "description": f"Starting at {path[0]}",
        "details": f"You are at {path[0]}. " + 
                   (f"Near landmarks: {', '.join(start_landmarks)}. " if start_landmarks else ""),
        "distance": 0,
        "cumulative_distance": 0
    }
    instructions.append(start_instruction)
    
    cumulative_distance = 0
    
    for i in range(len(path)-1):
        a = path[i]
        b = path[i+1]
        attrs = next((e[1] for e in GRAPH[a] if e[0] == b), {})
        
        dist = attrs.get("distance", 0)
        cumulative_distance += dist
        typ = attrs.get("type", "corridor")
        name = attrs.get("name", "")
        width = attrs.get("width", 2.0)
        crowd = attrs.get("crowd", 0)
        
        # Direction calculation
        xa, ya = NODES[a]["coord"]
        xb, yb = NODES[b]["coord"]
        dx, dy = xb - xa, yb - ya
        angle = math.degrees(math.atan2(dy, dx))
        
        direction = get_cardinal_direction(angle)
        
        # Build instruction
        description = f"Walk {direction} for {int(dist)} meters"
        
        details = f"Proceed {direction} along {name}"
        
        if typ == "stairs":
            details += f". CAUTION: Stairs ahead. {name}. Use handrail for safety"
        elif typ == "elevator":
            details += f". Take elevator {name}"
        
        if crowd > 0.6:
            details += ". Note: High crowd levels ahead, proceed carefully"
        
        if width < 1.5:
            details += ". Note: Narrow passage ahead"
        
        # Add landmarks at destination
        dest_landmarks = NODES[b].get("landmarks", [])
        if dest_landmarks:
            details += f". Approaching {b}. Landmarks: {', '.join(dest_landmarks)}"
        
        instruction = {
            "step": i + 1,
            "action": "move",
            "from": a,
            "to": b,
            "direction": direction,
            "description": description,
            "details": details,
            "distance": int(dist),
            "cumulative_distance": int(cumulative_distance),
            "path_type": typ,
            "warnings": []
        }
        
        # Add warnings
        if typ == "stairs":
            instruction["warnings"].append("Stairs ahead - use caution")
        if crowd > 0.7:
            instruction["warnings"].append("Heavy crowd - proceed slowly")
        if width < 1.3:
            instruction["warnings"].append("Narrow path")
        
        instructions.append(instruction)
    
    # Arrival instruction
    end_landmarks = NODES[path[-1]].get("landmarks", [])
    arrival = {
        "step": len(path),
        "action": "arrive",
        "description": f"Arrived at destination: {path[-1]}",
        "details": f"You have reached {path[-1]}. " + 
                   (f"Landmarks: {', '.join(end_landmarks)}" if end_landmarks else ""),
        "distance": 0,
        "cumulative_distance": int(cumulative_distance)
    }
    instructions.append(arrival)
    
    return instructions

def get_cardinal_direction(angle: float) -> str:
    """Convert angle to cardinal direction"""
    angle = angle % 360
    if angle < 0:
        angle += 360
    
    if 337.5 <= angle or angle < 22.5:
        return "east"
    elif 22.5 <= angle < 67.5:
        return "northeast"
    elif 67.5 <= angle < 112.5:
        return "north"
    elif 112.5 <= angle < 157.5:
        return "northwest"
    elif 157.5 <= angle < 202.5:
        return "west"
    elif 202.5 <= angle < 247.5:
        return "southwest"
    elif 247.5 <= angle < 292.5:
        return "south"
    else:
        return "southeast"

# -----------------------
# Enhanced CSP with Logic
# -----------------------
def csp_filter_advanced(paths: List[List[str]], prefs: Preferences, context: ContextModel) -> List[Tuple[List[str], str]]:
    """
    Advanced CSP filtering with explanation of constraint violations
    Returns: List of (path, explanation) tuples
    """
    results = []
    
    for p in paths:
        violations = []
        metrics = route_metrics(p, prefs)
        
        # Hard constraints
        if prefs.avoid_stairs and metrics.get("stairs_used", 0) > 0:
            violations.append(f"Contains {metrics['stairs_used']} stair segment(s)")
        
        if len(p) - 1 > prefs.max_steps:
            violations.append(f"Path has {len(p)-1} steps, exceeds maximum of {prefs.max_steps}")
        
        # Emergency context - avoid crowded areas
        if context.emergency and metrics.get("avg_crowd_level", 0) > 0.5:
            violations.append("Emergency mode: path has high crowd levels")
        
        # Accessibility constraints
        if metrics.get("min_width_m", 2.0) < 1.0:
            violations.append("Contains very narrow passages (< 1m wide)")
        
        if violations:
            explanation = "Rejected: " + "; ".join(violations)
        else:
            explanation = "Passes all constraints"
        
        results.append((p, explanation, len(violations) == 0))
    
    # Return only valid paths with explanations
    return [(p, exp) for p, exp, valid in results if valid]

# -----------------------
# Enhanced Utility with Game Theory
# -----------------------
def multi_objective_utility(path: List[str], prefs: Preferences, context: ContextModel) -> Tuple[float, Dict[str, float]]:
    """
    Calculate utility using weighted sum of objectives
    Returns: (total_utility, component_scores)
    """
    m = route_metrics(path, prefs)
    
    # Individual objective scores (0-1, higher is better)
    objectives = {}
    
    # Distance objective
    dist = m["distance_m"]
    objectives["distance"] = 1.0 / (1.0 + dist / 50.0)  # normalize by 50m
    
    # Turn minimization
    turns = m["turns"]
    objectives["turns"] = 1.0 / (1.0 + turns / 5.0)
    
    # Crowd avoidance
    avg_crowd = m.get("avg_crowd_level", 0.3)
    objectives["crowd"] = 1.0 - avg_crowd
    
    # Width preference (wider is better)
    min_width = m.get("min_width_m", 2.0)
    objectives["width"] = min(1.0, min_width / 3.0)  # normalize by 3m
    
    # Lighting
    avg_lighting = m.get("avg_lighting", 0.8)
    objectives["lighting"] = avg_lighting
    
    # Accessibility score
    objectives["accessibility"] = m.get("accessibility_score", 50) / 100.0
    
    # Stairs/elevator preference
    if prefs.prefer_elevator:
        objectives["elevator_bonus"] = m.get("elevators_used", 0) * 0.3
    else:
        objectives["elevator_bonus"] = 0.0
    
    # Define weights based on preferences and context
    weights = {
        "distance": 0.25 if prefs.minimize_distance else 0.10,
        "turns": 0.15 if prefs.minimize_turns else 0.05,
        "crowd": 0.20 if prefs.avoid_crowds else 0.05,
        "width": 0.15 if prefs.prefer_wide_paths else 0.05,
        "lighting": 0.10,
        "accessibility": 0.15,
        "elevator_bonus": 0.10 if prefs.prefer_elevator else 0.0
    }
    
    # Emergency context - prioritize speed and low crowd
    if context.emergency:
        weights["distance"] = 0.40
        weights["crowd"] = 0.30
        weights["turns"] = 0.05
    
    # Calculate weighted sum
    total_utility = sum(weights[k] * objectives[k] for k in weights)
    
    # Normalize by sum of weights
    weight_sum = sum(weights.values())
    if weight_sum > 0:
        total_utility /= weight_sum
    
    return total_utility, objectives

def pareto_optimal_filter(paths: List[List[str]], prefs: Preferences, context: ContextModel) -> List[List[str]]:
    """
    Filter paths to only keep Pareto-optimal solutions
    A path is Pareto-optimal if no other path is better in all objectives
    """
    if not paths:
        return []
    
    # Calculate objectives for all paths
    path_objectives = []
    for p in paths:
        _, objectives = multi_objective_utility(p, prefs, context)
        # Use key objectives: distance, crowd, accessibility
        obj_tuple = (
            objectives["distance"],
            objectives["crowd"],
            objectives["accessibility"],
            objectives["width"]
        )
        path_objectives.append((p, obj_tuple))
    
    # Find Pareto frontier
    pareto_paths = []
    
    for i, (path_i, obj_i) in enumerate(path_objectives):
        is_dominated = False
        
        for j, (path_j, obj_j) in enumerate(path_objectives):
            if i == j:
                continue
            
            # Check if path_j dominates path_i (better in all objectives)
            if all(obj_j[k] >= obj_i[k] for k in range(len(obj_i))) and \
               any(obj_j[k] > obj_i[k] for k in range(len(obj_i))):
                is_dominated = True
                break
        
        if not is_dominated:
            pareto_paths.append(path_i)
    
    return pareto_paths

# -----------------------
# Machine Learning Component (Simple)
# -----------------------
class RoutePredictor:
    """
    Simple learning system that tracks user choices to improve recommendations
    In production, this would use actual ML models
    """
    def __init__(self):
        self.user_history = []  # Store (preferences, chosen_path_features)
    
    def record_choice(self, prefs: Preferences, path: List[str], metrics: Dict[str, Any]):
        """Record a user's route choice"""
        features = {
            "avoided_stairs": prefs.avoid_stairs,
            "preferred_elevator": prefs.prefer_elevator,
            "distance": metrics["distance_m"],
            "turns": metrics["turns"],
            "crowd": metrics.get("avg_crowd_level", 0),
            "accessibility": metrics.get("accessibility_score", 50)
        }
        self.user_history.append((prefs.dict(), features))
    
    def predict_preference_weights(self, prefs: Preferences) -> Dict[str, float]:
        """
        Predict weight preferences based on historical choices
        Simple heuristic approach - in production use regression/NN
        """
        if len(self.user_history) < 3:
            # Not enough data, return defaults
            return {
                "distance": 0.25,
                "turns": 0.15,
                "crowd": 0.20,
                "width": 0.15
            }
        
        # Analyze patterns in user choices
        similar_choices = [
            features for hist_prefs, features in self.user_history
            if hist_prefs["avoid_stairs"] == prefs.avoid_stairs
        ]
        
        if not similar_choices:
            return {"distance": 0.25, "turns": 0.15, "crowd": 0.20, "width": 0.15}
        
        # Calculate average chosen metrics
        avg_distance = sum(c["distance"] for c in similar_choices) / len(similar_choices)
        avg_turns = sum(c["turns"] for c in similar_choices) / len(similar_choices)
        avg_crowd = sum(c["crowd"] for c in similar_choices) / len(similar_choices)
        
        # Adjust weights based on patterns
        weights = {
            "distance": 0.30 if avg_distance < 40 else 0.15,
            "turns": 0.20 if avg_turns < 3 else 0.10,
            "crowd": 0.25 if avg_crowd < 0.3 else 0.15,
            "width": 0.15
        }
        
        return weights

# Global predictor instance
route_predictor = RoutePredictor()

# -----------------------
# Main Navigation Endpoint
# -----------------------
@app.post("/navigate")
def navigate(req: NavigateRequest):
    start = req.start
    end = req.end
    prefs = req.preferences or Preferences()
    context = req.context or ContextModel(time=datetime.now().isoformat(), crowd_aware=True)

    if start not in NODES or end not in NODES:
        raise HTTPException(status_code=400, detail="Unknown start or end node")

    # Strategy: Use multiple pathfinding algorithms for diversity
    all_paths = []
    
    # 1. Standard weighted A*
    path1 = weighted_astar(start, end, prefs, weight=1.0)
    if path1:
        all_paths.append(path1)
    
    # 2. Greedy weighted A* (faster, potentially different)
    path2 = weighted_astar(start, end, prefs, weight=1.5)
    if path2 and path2 not in all_paths:
        all_paths.append(path2)
    
    # 3. Bidirectional A* (efficient for long paths)
    path3 = bidirectional_astar(start, end, prefs)
    if path3 and path3 not in all_paths:
        all_paths.append(path3)
    
    # 4. K-shortest paths for diversity
    k_paths = k_shortest_paths(start, end, prefs, k=4)
    for kp in k_paths:
        if kp not in all_paths:
            all_paths.append(kp)
    
    if not all_paths:
        return {
            "success": False,
            "chosen_route": None, 
            "alternatives": [], 
            "explanation": "No path found between start and end",
            "algorithm_used": "Multiple A* variants"
        }

    # 2. CSP filtering with explanations
    filtered_results = csp_filter_advanced(all_paths, prefs, context)
    
    explanation = f"Generated {len(all_paths)} candidate paths using multiple algorithms. "
    
    if not filtered_results:
        # Relax constraints if all filtered out
        explanation += "All paths violated hard constraints. Relaxing constraints. "
        filtered_paths = all_paths
    else:
        filtered_paths = [p for p, _ in filtered_results]
        explanation += f"CSP filtering retained {len(filtered_paths)} valid paths. "

    # 3. Pareto optimal filtering for multi-objective optimization
    pareto_paths = pareto_optimal_filter(filtered_paths, prefs, context)
    explanation += f"Pareto optimization identified {len(pareto_paths)} non-dominated solutions. "

    # 4. Calculate utilities for all Pareto-optimal paths
    scored_paths = []
    for p in pareto_paths:
        utility, objectives = multi_objective_utility(p, prefs, context)
        scored_paths.append((utility, p, objectives))

    # Sort by utility
    scored_paths.sort(key=lambda x: x[0], reverse=True)

    # 5. Select best route
    best_utility, best_path, best_objectives = scored_paths[0]
    chosen_instructions = path_to_instructions(best_path, prefs)
    chosen_metrics = route_metrics(best_path, prefs)
    
    explanation += f"Selected route with highest utility score ({round(best_utility, 3)}). "
    
    # Record choice for learning
    route_predictor.record_choice(prefs, best_path, chosen_metrics)

    # 6. Generate alternatives
    alternatives = []
    for utility, path, objectives in scored_paths[1:4]:  # Top 3 alternatives
        alt_instructions = path_to_instructions(path, prefs)
        alt_metrics = route_metrics(path, prefs)
        
        # Generate explanation for this alternative
        alt_explanation = generate_alternative_explanation(
            alt_metrics, chosen_metrics, objectives, best_objectives
        )
        
        alternatives.append({
            "label": f"Alternative {len(alternatives) + 1}",
            "instructions": alt_instructions,
            "metrics": alt_metrics,
            "utility": round(utility, 3),
            "explanation": alt_explanation,
            "objectives": {k: round(v, 3) for k, v in objectives.items()}
        })

    response = {
        "success": True,
        "chosen_route": {
            "instructions": chosen_instructions,
            "metrics": chosen_metrics,
            "explanation": explanation,
            "utility": round(best_utility, 3),
            "objectives": {k: round(v, 3) for k, v in best_objectives.items()}
        },
        "alternatives": alternatives,
        "algorithm_info": {
            "pathfinding": "Weighted A*, Bidirectional A*, K-Shortest Paths",
            "optimization": "Multi-objective utility with Pareto filtering",
            "constraint_satisfaction": "CSP with hard/soft constraints",
            "total_candidates_generated": len(all_paths),
            "pareto_optimal_count": len(pareto_paths)
        },
        "accessibility_recommendations": generate_accessibility_tips(chosen_metrics, prefs)
    }
    
    return response

def generate_alternative_explanation(alt_metrics: Dict, best_metrics: Dict, 
                                     alt_obj: Dict, best_obj: Dict) -> str:
    """Generate human-readable explanation for why this alternative might be chosen"""
    explanations = []
    
    if alt_metrics["distance_m"] < best_metrics["distance_m"]:
        diff = best_metrics["distance_m"] - alt_metrics["distance_m"]
        explanations.append(f"Shorter by {round(diff, 1)}m")
    
    if alt_metrics["turns"] < best_metrics["turns"]:
        explanations.append(f"Fewer turns ({alt_metrics['turns']} vs {best_metrics['turns']})")
    
    if alt_metrics.get("avg_crowd_level", 0) < best_metrics.get("avg_crowd_level", 0):
        explanations.append("Less crowded")
    
    if alt_metrics.get("accessibility_score", 50) > best_metrics.get("accessibility_score", 50):
        explanations.append("Higher accessibility score")
    
    if alt_metrics.get("stairs_used", 0) < best_metrics.get("stairs_used", 0):
        explanations.append("Fewer stairs")
    
    if alt_metrics.get("min_width_m", 2.0) > best_metrics.get("min_width_m", 2.0):
        explanations.append("Wider paths")
    
    if not explanations:
        explanations.append("Balanced tradeoff across objectives")
    
    return "Advantages: " + ", ".join(explanations)

def generate_accessibility_tips(metrics: Dict, prefs: Preferences) -> List[str]:
    """Generate personalized accessibility recommendations"""
    tips = []
    
    if metrics.get("stairs_used", 0) > 0:
        tips.append("Route contains stairs. Use handrails and proceed carefully.")
    
    if metrics.get("avg_crowd_level", 0) > 0.6:
        tips.append("High crowd levels expected. Consider traveling during off-peak hours.")
    
    if metrics.get("min_width_m", 2.0) < 1.5:
        tips.append("Route has narrow sections. Stay alert for obstacles.")
    
    if metrics.get("turns", 0) > 5:
        tips.append("Route has multiple turns. Listen carefully to voice instructions.")
    
    if metrics.get("avg_lighting", 0.8) < 0.7:
        tips.append("Some areas have lower lighting. Consider using assistive devices.")
    
    if metrics.get("accessibility_score", 50) < 60:
        tips.append("Route has moderate accessibility. Consider requesting assistance if needed.")
    
    tips.append("Voice navigation will provide step-by-step guidance with landmarks.")
    
    return tips

# -----------------------
# Additional Endpoints
# -----------------------
@app.get("/places")
def get_places():
    """Get all available locations"""
    return {
        "places": [
            {
                "name": name,
                "type": data.get("type", "unknown"),
                "landmarks": data.get("landmarks", []),
                "coordinates": data["coord"]
            }
            for name, data in NODES.items()
        ]
    }

@app.get("/node/{node_name}")
def get_node_info(node_name: str):
    """Get detailed information about a specific node"""
    if node_name not in NODES:
        raise HTTPException(status_code=404, detail="Node not found")
    
    node = NODES[node_name]
    connections = GRAPH.get(node_name, [])
    
    return {
        "name": node_name,
        "type": node.get("type", "unknown"),
        "coordinates": node["coord"],
        "landmarks": node.get("landmarks", []),
        "connections": [
            {
                "destination": dest,
                "distance": attrs["distance"],
                "type": attrs["type"],
                "width": attrs.get("width", 2.0),
                "crowd_level": attrs.get("crowd", 0.0)
            }
            for dest, attrs in connections
        ]
    }

@app.post("/feedback")
def submit_feedback(route_data: Dict[str, Any]):
    """
    Allow users to submit feedback on routes
    This helps the learning component improve
    """
    # In production, store this in a database
    if "rating" in route_data and "path" in route_data:
        # Could use this to retrain the predictor
        return {"success": True, "message": "Feedback recorded"}
    return {"success": False, "message": "Invalid feedback format"}

@app.get("/")
def root():
    return {
        "name": "Indoor Navigation AI Backend",
        "version": "2.0 (Enhanced)",
        "features": [
            "Multiple A* search variants (Weighted, Bidirectional)",
            "K-Shortest Paths for diversity",
            "Constraint Satisfaction Problem (CSP) filtering",
            "Multi-objective optimization with Pareto filtering",
            "Game theory utility scoring",
            "Adaptive heuristics",
            "Enhanced voice instructions with landmarks",
            "Accessibility scoring system",
            "Simple learning component",
            "Emergency routing context"
        ],
        "ai_techniques": [
            "Search Algorithms (A*, Bidirectional Search)",
            "Heuristic Functions (Manhattan, Euclidean, Adaptive)",
            "Constraint Satisfaction (Hard/Soft constraints)",
            "Multi-objective Optimization (Pareto optimality)",
            "Game Theory (Utility functions)",
            "Simple Machine Learning (Pattern recognition)",
            "Knowledge Representation (Graph structures)"
        ]
    }

@app.get("/health")
def health_check():
    return {"status": "healthy", "nodes": len(NODES), "edges": sum(len(v) for v in GRAPH.values())}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)