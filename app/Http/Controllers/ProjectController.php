<?php

namespace App\Http\Controllers;

use App\Models\MarketRate;
use App\Models\Project;
use App\Models\Share;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProjectController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('projects/index', ['projects' => $request->user()->projects()->latest('updated_at')->get(['id', 'name', 'client', 'place', 'total', 'area', 'updated_at'])]);
    }

    public function create(Request $request): Response
    {
        return Inertia::render('projects/create', ['market' => MarketRate::list(), 'own' => $request->user()->rates]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->room($request->user());
        $project = $request->user()->projects()->create($this->read($request));

        return redirect()->route('projects.show', $project);
    }

    public function show(Request $request, int $project): Response
    {
        return Inertia::render('projects/show', $this->page($request, $project) + [
            'market' => MarketRate::list(), 'own' => $request->user()->rates,
            'shares' => $this->mine($request, $project)->shares()->latest()->get(['id', 'token', 'total', 'opened_at', 'created_at'])
                ->map(fn (Share $share): array => $share->only(['id', 'total', 'opened_at', 'created_at']) + ['url' => route('shared', $share->token)]),
        ]);
    }

    /** Prints. Which report it is stays in the address, so it can be opened again. */
    public function report(Request $request, int $project): Response
    {
        return Inertia::render('projects/report', $this->page($request, $project));
    }

    /** Saved while the person types. The revision keeps one tab from writing over another. */
    public function update(Request $request, int $project): JsonResponse
    {
        $this->writable($request->user());
        $revision = $request->validate(['revision' => 'required|integer'])['revision'];
        $changes = $this->read($request);

        return DB::transaction(function () use ($request, $project, $revision, $changes): JsonResponse {
            $row = $request->user()->projects()->lockForUpdate()->findOrFail($project);
            if ($row->revision !== $revision) {
                return response()->json(['message' => __('app.changed_elsewhere')], 409);
            }
            $row->forceFill(['revision' => $revision + 1])->fill($changes)->save();

            return response()->json(['revision' => $row->revision]);
        });
    }

    public function copy(Request $request, int $project): RedirectResponse
    {
        $this->room($request->user());
        $row = $this->mine($request, $project);
        $copy = $request->user()->projects()->create(['name' => mb_substr($row->name, 0, 145).' ('.__('app.copy').')'] + $row->only(['client', 'place', 'data', 'total', 'area']));

        return redirect()->route('projects.show', $copy);
    }

    public function destroy(Request $request, int $project): RedirectResponse
    {
        $this->mine($request, $project)->delete();

        return redirect()->route('projects.index')->with('success', __('app.deleted'));
    }

    public function share(Request $request, int $project): RedirectResponse
    {
        abort_unless($request->user()->may('client_links'), 403);
        $row = $this->mine($request, $project);
        $quote = $request->validate(['quote' => 'required|array', 'quote.title' => 'required|string|max:160', 'quote.sections' => 'required|array|max:60', 'quote.total' => 'required|numeric|min:0'])['quote'];
        $quote = $request->input('quote') + $quote;
        $this->size($quote);
        $row->shares()->create(['token' => Str::random(32), 'quote' => $quote, 'total' => $quote['total']]);

        return back()->with('success', __('app.link_made'));
    }

    public function unshare(Request $request, int $project, int $share): RedirectResponse
    {
        $this->mine($request, $project)->shares()->findOrFail($share)->delete();

        return back()->with('success', __('app.link_closed'));
    }

    /** @return array<string, mixed> */
    private function page(Request $request, int $project): array
    {
        return ['project' => $this->mine($request, $project)->only(['id', 'name', 'client', 'place', 'data', 'revision', 'updated_at'])];
    }

    private function mine(Request $request, int $project): Project
    {
        return $request->user()->projects()->findOrFail($project);
    }

    /** @return array<string, mixed> */
    private function read(Request $request): array
    {
        $fields = $request->validate([
            'name' => 'required|string|max:160', 'client' => 'nullable|string|max:160', 'place' => 'nullable|string|max:200',
            'total' => 'required|numeric|min:0|max:9999999999999', 'area' => 'required|numeric|min:0|max:999999999',
            'data' => 'required|array', 'data.items' => 'present|array|max:1000', 'data.items.*.id' => 'required|string|max:40', 'data.items.*.kind' => 'required|string|max:20',
            'data.items.*.lines' => 'present|array|max:500', 'data.rates' => 'required|array|max:100', 'data.rates.*.rate' => 'required|numeric|min:0|max:99999999',
        ]);
        // The rules name only what this server depends on. The rest is the browser's own, and is shown to nobody else.
        $fields['data'] = $request->input('data');
        $this->size($fields['data']);

        return $fields;
    }

    /** @param array<string, mixed> $data */
    private function size(array $data): void
    {
        if (strlen((string) json_encode($data)) > config('estimate.max_project_bytes')) {
            throw ValidationException::withMessages(['data' => __('app.too_big')]);
        }
    }

    private function writable(User $user): void
    {
        abort_unless($user->canWrite(), 403, __('app.read_only'));
    }

    private function room(User $user): void
    {
        $this->writable($user);
        if (! $user->roomForProject()) {
            throw ValidationException::withMessages(['name' => __('app.project_limit')]);
        }
    }
}
