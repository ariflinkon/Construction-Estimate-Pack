<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name', 160);
            $table->string('client', 160)->nullable();
            $table->string('place', 200)->nullable();
            $table->mediumText('data');
            // Shown in the list only. The estimate itself is always worked out from the data.
            $table->decimal('total', 16, 2)->default(0);
            $table->decimal('area', 12, 2)->default(0);
            $table->unsignedInteger('revision')->default(1);
            $table->timestamps();
            $table->index(['user_id', 'updated_at']);
        });
        Schema::create('shares', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained()->cascadeOnDelete();
            $table->string('token', 40)->unique();
            $table->mediumText('quote');
            $table->decimal('total', 16, 2)->default(0);
            $table->timestamp('opened_at')->nullable();
            $table->timestamps();
        });
        Schema::create('market_rates', function (Blueprint $table) {
            $table->id();
            $table->string('key', 40)->unique();
            $table->decimal('rate', 12, 2);
            $table->string('source', 200)->nullable();
            $table->string('url', 500)->nullable();
            $table->date('checked_on');
            $table->boolean('estimated')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('market_rates');
        Schema::dropIfExists('shares');
        Schema::dropIfExists('projects');
    }
};
