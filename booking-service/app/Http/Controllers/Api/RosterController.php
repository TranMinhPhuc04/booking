<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Roster;
use Illuminate\Http\Request;


class RosterController extends Controller
{
    public function index()
    {
        return response()->json(Roster::with(['therapist', 'location'])->get());
    }

    public function store(Request $request)
    {
        $request->validate([
            'therapist_id' => 'required|exists:users,id',
            'location_id' => 'required|exists:locations,id',
            'work_hours' => 'required|array',
        ]);

        $roster = Roster::create($request->all());

        return response()->json(['message' => 'Roster created successfully', 'data' => $roster]);
    }

    public function update(Request $request, Roster $roster)
    {
        $roster->update($request->all());

        return response()->json(['message' => 'Roster updated successfully', 'data' => $roster]);
    }

    public function destroy(Roster $roster)
    {
        $roster->delete();
        return response()->json(['message' => 'Roster deleted']);
    }
}
