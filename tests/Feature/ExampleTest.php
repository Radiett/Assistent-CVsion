<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_page_renders_successfully(): void
    {
        $response = $this->get('/');
        $response->assertStatus(200);
    }

    public function test_all_phase_one_navigation_routes_render_successfully(): void
    {
        $this->get('/analyzer')->assertStatus(200);
        $this->get('/job-matching')->assertStatus(200);
        $this->get('/history')->assertStatus(200);
        $this->get('/settings')->assertStatus(200);
    }
}
