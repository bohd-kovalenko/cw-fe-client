import { Component, signal, OnInit, OnDestroy } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';
import axios from 'axios';

interface SearchResponse {
  query: string;
  results: string[];
  resultCount: number;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit, OnDestroy {
  protected readonly searchQuery = signal('');
  protected readonly searchResults = signal<string[]>([]);
  protected readonly isConnected = signal(true);
  protected readonly isSearching = signal(false);

  private readonly API_URL = 'http://localhost:8086';
  private searchSubject = new Subject<string>();

  ngOnInit(): void {
    this.setupDebounce();
  }

  ngOnDestroy(): void {
    this.searchSubject.complete();
  }

  private setupDebounce(): void {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(query => {
      this.sendSearch(query);
    });
  }

  private async sendSearch(query: string): Promise<void> {
    if (!query.trim()) {
      this.searchResults.set([]);
      this.isSearching.set(false);
      return;
    }

    try {
      const response = await axios.get<SearchResponse>(`${this.API_URL}/search`, {
        params: { q: query }
      });
      this.searchResults.set(response.data.results);
      this.isConnected.set(true);
    } catch (error) {
      this.isConnected.set(false);
      this.searchResults.set([]);
    } finally {
      this.isSearching.set(false);
    }
  }

  onSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const query = input.value;
    this.searchQuery.set(query);
    this.isSearching.set(true);
    this.searchSubject.next(query);
  }
}
