import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { BookOpen, Search, ExternalLink, Eye, Heart, Trash2 } from "lucide-react";

interface OpenLibraryDoc {
  key: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  isbn?: string[];
  subject?: string[];
  language?: string[];
  edition_count?: number;
  ratings_average?: number;
}

interface FavoriteBook {
  key: string;
  title: string;
  author?: string;
  year?: number;
  cover?: number;
  isbn?: string;
  subject?: string;
  rating?: number;
  savedAt: number;
}

const FAV_KEY = "kfu.library.favorites";

function loadFavorites(): FavoriteBook[] {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveFavorites(favs: FavoriteBook[]) {
  localStorage.setItem(FAV_KEY, JSON.stringify(favs));
  window.dispatchEvent(new Event("favorites-changed"));
}

export default function Library() {
  const [bookQuery, setBookQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [favorites, setFavorites] = useState<FavoriteBook[]>(loadFavorites());

  useEffect(() => {
    const handler = () => setFavorites(loadFavorites());
    window.addEventListener("favorites-changed", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("favorites-changed", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const { data: booksData, isLoading: booksLoading, isFetching: booksFetching } = useQuery<{ docs?: OpenLibraryDoc[]; numFound?: number }>({
    queryKey: ["openLibrary", activeQuery],
    queryFn: async () => {
      if (!activeQuery) return { docs: [], numFound: 0 };
      const res = await fetch(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(activeQuery)}&limit=24&fields=key,title,author_name,first_publish_year,cover_i,isbn,subject,language,edition_count,ratings_average`
      );
      if (!res.ok) return { docs: [], numFound: 0 };
      return res.json();
    },
    enabled: !!activeQuery,
  });

  const books = booksData?.docs ?? [];
  const favKeys = new Set(favorites.map((f) => f.key));

  const submitBookSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveQuery(bookQuery.trim());
  };

  const toggleFavorite = (b: OpenLibraryDoc) => {
    const exists = favKeys.has(b.key);
    let next: FavoriteBook[];
    if (exists) {
      next = favorites.filter((f) => f.key !== b.key);
    } else {
      next = [
        ...favorites,
        {
          key: b.key,
          title: b.title || "Untitled",
          author: b.author_name?.slice(0, 2).join(", "),
          year: b.first_publish_year,
          cover: b.cover_i,
          isbn: b.isbn?.[0],
          subject: b.subject?.[0],
          rating: b.ratings_average,
          savedAt: Date.now(),
        },
      ];
    }
    saveFavorites(next);
    setFavorites(next);
  };

  const removeFavorite = (key: string) => {
    const next = favorites.filter((f) => f.key !== key);
    saveFavorites(next);
    setFavorites(next);
  };

  const clearFavorites = () => {
    if (confirm("Remove all favorites?")) {
      saveFavorites([]);
      setFavorites([]);
    }
  };

  const quickSearches = ["Computer Science", "Engineering", "Medicine", "Business", "Mathematics", "Arabic Literature"];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-primary" /> Library
        </h1>
        <p className="text-muted-foreground mt-1">Search millions of books and save your favorites</p>
      </div>

      <Tabs defaultValue="books" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="books" className="gap-2"><BookOpen className="h-4 w-4" />Books</TabsTrigger>
          <TabsTrigger value="favorites" className="gap-2">
            <Heart className="h-4 w-4" />Favorites
            {favorites.length > 0 && <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">{favorites.length}</Badge>}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="books" className="space-y-4 mt-4">
          <form onSubmit={submitBookSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search millions of books — try 'algorithms', 'organic chemistry', 'الأدب العربي'..."
                value={bookQuery}
                onChange={(e) => setBookQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Button type="submit" disabled={!bookQuery.trim()}>Search</Button>
          </form>

          <div className="flex flex-wrap gap-2">
            <span className="text-xs text-muted-foreground self-center">Quick:</span>
            {quickSearches.map((q) => (
              <Button
                key={q}
                variant="outline"
                size="sm"
                className="text-xs h-7"
                onClick={() => { setBookQuery(q); setActiveQuery(q); }}
              >
                {q}
              </Button>
            ))}
          </div>

          {!activeQuery && (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p>Search to discover millions of titles, previews, and references.</p>
              </CardContent>
            </Card>
          )}

          {(booksLoading || booksFetching) && activeQuery && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-56 rounded-xl" />)}
            </div>
          )}

          {!booksLoading && !booksFetching && activeQuery && books.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <p>No books found for "{activeQuery}".</p>
              </CardContent>
            </Card>
          )}

          {books.length > 0 && (
            <>
              <p className="text-xs text-muted-foreground">
                Showing {books.length} of {booksData?.numFound?.toLocaleString() ?? 0} results
              </p>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {books.map((b) => {
                  const thumb = b.cover_i ? `https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg` : null;
                  const detailUrl = `https://openlibrary.org${b.key}`;
                  const readUrl = b.isbn?.[0] ? `https://archive.org/details/isbn_${b.isbn[0]}` : null;
                  const isFav = favKeys.has(b.key);
                  return (
                    <Card key={b.key} className="hover:shadow-md transition-shadow flex flex-col">
                      <CardHeader className="pb-2 pt-4 px-4">
                        <div className="flex gap-3">
                          {thumb ? (
                            <img src={thumb} alt={b.title} className="w-16 h-24 object-cover rounded shadow-sm flex-shrink-0 bg-muted" loading="lazy" />
                          ) : (
                            <div className="w-16 h-24 bg-muted rounded flex items-center justify-center flex-shrink-0">
                              <BookOpen className="h-6 w-6 text-muted-foreground" />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <CardTitle className="text-sm font-semibold line-clamp-2">{b.title}</CardTitle>
                            {b.author_name && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">by {b.author_name.slice(0, 2).join(", ")}</p>}
                            {b.first_publish_year && <p className="text-xs text-muted-foreground">{b.first_publish_year}</p>}
                            {b.ratings_average && (
                              <p className="text-xs text-amber-600 mt-0.5">★ {b.ratings_average.toFixed(1)}</p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 flex-shrink-0"
                            onClick={() => toggleFavorite(b)}
                            title={isFav ? "Remove from favorites" : "Add to favorites"}
                          >
                            <Heart className={`h-4 w-4 ${isFav ? "fill-red-500 text-red-500" : "text-muted-foreground"}`} />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="px-4 pb-4 flex-1 flex flex-col justify-between gap-3">
                        {b.subject && b.subject[0] && (
                          <Badge variant="outline" className="text-xs self-start line-clamp-1">{b.subject[0]}</Badge>
                        )}
                        {b.edition_count && (
                          <p className="text-xs text-muted-foreground">{b.edition_count} edition{b.edition_count > 1 ? "s" : ""}</p>
                        )}
                        <div className="flex gap-2 mt-auto">
                          {readUrl && (
                            <a href={readUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
                              <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs">
                                <Eye className="h-3.5 w-3.5" /> Read
                              </Button>
                            </a>
                          )}
                          <a href={detailUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
                            <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs">
                              <ExternalLink className="h-3.5 w-3.5" /> Details
                            </Button>
                          </a>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="favorites" className="space-y-4 mt-4">
          {favorites.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <Heart className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p>No favorites yet. Tap the heart icon on any book to add it here.</p>
              </CardContent>
            </Card>
          )}

          {favorites.length > 0 && (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{favorites.length} saved book{favorites.length > 1 ? "s" : ""}</p>
                <Button variant="outline" size="sm" onClick={clearFavorites} className="gap-1.5 text-xs">
                  <Trash2 className="h-3.5 w-3.5" /> Clear all
                </Button>
              </div>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {favorites
                  .slice()
                  .sort((a, b) => b.savedAt - a.savedAt)
                  .map((f) => {
                    const thumb = f.cover ? `https://covers.openlibrary.org/b/id/${f.cover}-M.jpg` : null;
                    const detailUrl = `https://openlibrary.org${f.key}`;
                    const readUrl = f.isbn ? `https://archive.org/details/isbn_${f.isbn}` : null;
                    return (
                      <Card key={f.key} className="hover:shadow-md transition-shadow flex flex-col">
                        <CardHeader className="pb-2 pt-4 px-4">
                          <div className="flex gap-3">
                            {thumb ? (
                              <img src={thumb} alt={f.title} className="w-16 h-24 object-cover rounded shadow-sm flex-shrink-0 bg-muted" loading="lazy" />
                            ) : (
                              <div className="w-16 h-24 bg-muted rounded flex items-center justify-center flex-shrink-0">
                                <BookOpen className="h-6 w-6 text-muted-foreground" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <CardTitle className="text-sm font-semibold line-clamp-2">{f.title}</CardTitle>
                              {f.author && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">by {f.author}</p>}
                              {f.year && <p className="text-xs text-muted-foreground">{f.year}</p>}
                              {f.rating && (
                                <p className="text-xs text-amber-600 mt-0.5">★ {f.rating.toFixed(1)}</p>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 flex-shrink-0"
                              onClick={() => removeFavorite(f.key)}
                              title="Remove from favorites"
                            >
                              <Heart className="h-4 w-4 fill-red-500 text-red-500" />
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent className="px-4 pb-4 flex-1 flex flex-col justify-between gap-3">
                          {f.subject && (
                            <Badge variant="outline" className="text-xs self-start line-clamp-1">{f.subject}</Badge>
                          )}
                          <div className="flex gap-2 mt-auto">
                            {readUrl && (
                              <a href={readUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
                                <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs">
                                  <Eye className="h-3.5 w-3.5" /> Read
                                </Button>
                              </a>
                            )}
                            <a href={detailUrl} target="_blank" rel="noopener noreferrer" className="flex-1">
                              <Button variant="outline" size="sm" className="w-full gap-1.5 text-xs">
                                <ExternalLink className="h-3.5 w-3.5" /> Details
                              </Button>
                            </a>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
