<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Category\CreateCategoryRequest;
use App\Http\Requests\Category\UpdateCategoryRequest;
use App\Models\Category;
use Illuminate\Http\Request;

class CategoryController extends Controller
{


    public function index(Request $request)
    {

        $page = $request->input('page',  config('pagination.page'));
        $perPage = $request->input('per_page', config('pagination.total_page'));
        $query = Category::with('services');
        $categories = $query->paginate($perPage, ['*'], 'page', $page);
        return response()->json(['categories' => $categories]);
    }


    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        //
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(CreateCategoryRequest $request)
    {
        //
        $category = Category::create($request->all());

        return response()->json(['categories' => $category]);
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //

        $category = Category::with('services')->findOrFail($id);

        return response()->json(['categories' => $category]);
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateCategoryRequest $request, $ad_category)
    {

        // Find the category by ID
        $category = Category::findOrFail($ad_category);

        // Update only the provided fields
        $category->update($request->all());


        return response()->json(['categories' => $category]);
    }


    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $ad_category)
    {
        // Find the category by ID
        $category = Category::find($ad_category);

        if (!$category) {
            // If the category is not found, return a 404 response
            return response()->json(['error' => 'Category not found'], 404);
        }

        // Delete the category
        $category->delete();

        // Return a success message
        return response()->json(['message' => 'Category successfully deleted'], 200);
    }
}
