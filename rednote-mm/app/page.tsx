"use client";

import React, { useEffect, useState } from "react";
import { createClient, User } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

const supabase = createClient(supabaseUrl, supabaseKey);

interface ProductTag {
  name: string;
  priceMmk: number;
}

interface CommentItem {
  id: string;
  user: string;
  text: string;
  time: string;
}

interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
  hashtags: string[];
  imageUrl: string;
  author: {
    name: string;
    avatar: string;
  };
  likes: number;
  collects: number;
  isLiked?: boolean;
  isCollected?: boolean;
  taggedProduct?: ProductTag;
  comments: CommentItem[];
}

interface DbNoteRow {
  id: string;
  title: string;
  content: string | null;
  category: string;
  hashtags: string[] | null;
  image_url: string;
  author_name: string;
  author_avatar: string;
  likes: number | null;
  collects: number | null;
  tagged_product_name: string | null;
  tagged_product_price: number | null;
  comments: CommentItem[] | null;
}

const CATEGORIES = [
  "All",
  "Yangon Cafes",
  "Food & Street Eats",
  "Skincare",
  "Yoga & Wellness",
  "Fashion",
  "Local Brands",
  "Travel",
  "Real Estate & Gold",
  "Tech",
];

const INITIAL_NOTES: Note[] = [
  {
    id: "sample-1",
    title: "ဗဟန်းဘက်က အေးအေးဆေးဆေး အလုပ်လုပ်လို့ကောင်းတဲ့ ကော်ဖီဆိုင်လေး ☕️",
    content:
      "Wi-Fi မြန်ပြီး ရှမ်းပြည်ထွက် ကော်ဖီစေ့စစ်စစ် သောက်ရတယ်။ တစ်ခွက်ကို ၆,၅၀၀ ကျပ်ဝန်းကျင်ပဲ ရှိလို့ တန်တယ်။",
    category: "Yangon Cafes",
    hashtags: ["#YangonCafe", "#Bahan", "#CoffeeLover"],
    imageUrl:
      "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80",
    author: { name: "Su Myat", avatar: "https://i.pravatar.cc/100?img=5" },
    likes: 342,
    collects: 128,
    comments: [
      { id: "c1", user: "Aung Kyaw", text: "ဆိုင်လိပ်စာလေး ပြောပြပါဦး", time: "2h ago" },
    ],
  },
  {
    id: "sample-2",
    title: "ရန်ကုန်ရာသီဥတုနဲ့ ကိုက်တဲ့ အဆီမပြန်စေမယ့် Skincare Routine ✨",
    content:
      "နေပူထဲထွက်ရင် လုံးဝစေးကပ်မနေဘဲ ပေါ့ပေါ့ပါးပါး ဖြစ်စေတဲ့ Gel Moisturizer နဲ့ Matte Sunscreen အတွဲလေးပါ။",
    category: "Skincare",
    hashtags: ["#SkincareMM", "#Sunscreen", "#YangonWeather"],
    imageUrl:
      "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&q=80",
    author: { name: "Thiri Beauty", avatar: "https://i.pravatar.cc/100?img=9" },
    likes: 891,
    collects: 410,
    taggedProduct: { name: "Aqua Gel Sunscreen SPF50", priceMmk: 38000 },
    comments: [],
  },
];

function mapRowToNote(row: DbNoteRow): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content || "",
    category: row.category,
    hashtags: row.hashtags || [],
    imageUrl: row.image_url,
    author: {
      name: row.author_name,
      avatar: row.author_avatar || "https://i.pravatar.cc/100?img=33",
    },
    likes: row.likes ?? 0,
    collects: row.collects ?? 0,
    taggedProduct:
      row.tagged_product_name && row.tagged_product_price
        ? {
            name: row.tagged_product_name,
            priceMmk: row.tagged_product_price,
          }
        : undefined,
    comments: Array.isArray(row.comments) ? row.comments : [],
  };
}

function extractStorageFilePath(imageUrl: string): string | null {
  const marker = "/object/public/note-images/";
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(imageUrl.slice(idx + marker.length).split("?")[0]);
}

export default function RedNoteMyanmarApp() {
  const [notes, setNotes] = useState<Note[]>(INITIAL_NOTES);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"discover" | "saved" | "profile">("discover");
  const [profileSubTab, setProfileSubTab] = useState<"my-notes" | "saved-notes">("my-notes");
  const [isAdminMode, setIsAdminMode] = useState(false);

  // Auth states
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authDisplayName, setAuthDisplayName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Order Modal states
  const [orderItem, setOrderItem] = useState<{
    productName: string;
    priceMmk: number;
    sellerName: string;
  } | null>(null);
  const [buyerName, setBuyerName] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [buyerAddress, setBuyerAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("KBZPay");
  const [orderConfirmedCode, setOrderConfirmedCode] = useState("");

  // Create Post form states
  const [authorName, setAuthorName] = useState("My Account");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Yangon Cafes");
  const [hashtagsInput, setHashtagsInput] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");

  const [commentText, setCommentText] = useState("");

  const activeUserName =
    (currentUser?.user_metadata?.display_name as string | undefined) ||
    currentUser?.email?.split("@")[0] ||
    authorName ||
    "Guest";

  useEffect(() => {
    if (!supabaseUrl || !supabaseKey) return;

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user ?? null;
      setCurrentUser(user);
      if (user) {
        const name =
          (user.user_metadata?.display_name as string | undefined) ||
          user.email?.split("@")[0] ||
          "My Account";
        setAuthorName(name);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setCurrentUser(user);
      if (user) {
        const name =
          (user.user_metadata?.display_name as string | undefined) ||
          user.email?.split("@")[0] ||
          "My Account";
        setAuthorName(name);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const fetchNotes = async () => {
      if (!supabaseUrl || !supabaseKey) {
        setStatusMsg(".env.local Key မစုံသေးပါ — Local Preview Mode ဖြင့် Run နေပါသည်။");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("notes")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        setStatusMsg("Supabase ချိတ်ဆက်မှု စစ်ဆေးပါ: " + error.message);
      } else if (data && data.length > 0) {
        setNotes(data.map((row) => mapRowToNote(row as DbNoteRow)));
        setStatusMsg("Supabase Database + Storage + Auth နှင့် ချိတ်ဆက်ပြီးပါပြီ ✓");
      } else {
        setStatusMsg("Database ချိတ်ဆက်ပြီးပါပြီ — Post အသစ် တင်စမ်းကြည့်ပါ!");
      }
      setLoading(false);
    };

    fetchNotes();
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail.trim() || !authPassword.trim() || authLoading) return;
    setAuthLoading(true);
    setAuthError("");

    if (!supabaseUrl || !supabaseKey) {
      setAuthError("Supabase Credential မစုံသေးပါ။");
      setAuthLoading(false);
      return;
    }

    if (authMode === "signup") {
      const cleanName = authDisplayName.trim() || authEmail.split("@")[0];
      const { data, error } = await supabase.auth.signUp({
        email: authEmail.trim(),
        password: authPassword,
        options: {
          data: { display_name: cleanName },
        },
      });

      if (error) {
        setAuthError(error.message);
        setAuthLoading(false);
        return;
      }

      if (data.user) {
        setAuthorName(cleanName);
      }
      setAuthLoading(false);
      setIsAuthModalOpen(false);
      setAuthPassword("");
      alert("Account ဆောက်ပြီးပါပြီ bro! Email Confirmation ဖွင့်ထားရင် Inbox စစ်ပါ၊ မဟုတ်ရင် ဝင်ပြီးပါပြီ ✓");
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: authEmail.trim(),
        password: authPassword,
      });

      if (error) {
        setAuthError(error.message);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(false);
      setIsAuthModalOpen(false);
      setAuthPassword("");
    }
  };

  const handleSignOut = async () => {
    if (supabaseUrl && supabaseKey) {
      await supabase.auth.signOut();
    }
    setCurrentUser(null);
    setAuthorName("My Account");
    if (activeTab === "profile") setActiveTab("discover");
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const uploadImageToStorage = async (file: File, noteId: string): Promise<string> => {
    const ext = file.name.split(".").pop() || "jpg";
    const filePath = `${noteId}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("note-images")
      .upload(filePath, file, { upsert: true });

    if (uploadError) {
      throw new Error("Storage ထဲ ပုံတင်မရပါ: " + uploadError.message);
    }

    const { data } = supabase.storage.from("note-images").getPublicUrl(filePath);
    return data.publicUrl;
  };

  const handlePublishNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || (!imageFile && !imagePreview) || submitting) return;
    setSubmitting(true);

    const parsedTags = hashtagsInput
      .split(" ")
      .filter((t) => t.trim() !== "")
      .map((t) => (t.startsWith("#") ? t : `#${t}`));

    const id = Date.now().toString();
    const authorDisplay = (authorName.trim() || activeUserName || "User").trim();
    const avatarUrl = "https://i.pravatar.cc/100?img=33";
    const prodName = productName.trim() || null;
    const prodPrice =
      productName.trim() && Number(productPrice) > 0 ? Number(productPrice) : null;

    let finalImageUrl = imagePreview;

    if (supabaseUrl && supabaseKey && imageFile) {
      try {
        finalImageUrl = await uploadImageToStorage(imageFile, id);
      } catch (err) {
        alert(err instanceof Error ? err.message : "ပုံတင်ရာတွင် အမှားရှိပါသည်။");
        setSubmitting(false);
        return;
      }
    }

    const newNote: Note = {
      id,
      title: title.trim(),
      content: content.trim(),
      category,
      hashtags: parsedTags.length > 0 ? parsedTags : ["#RedNoteMM"],
      imageUrl: finalImageUrl,
      author: { name: authorDisplay, avatar: avatarUrl },
      likes: 1,
      collects: 0,
      isLiked: true,
      taggedProduct:
        prodName && prodPrice ? { name: prodName, priceMmk: prodPrice } : undefined,
      comments: [],
    };

    if (supabaseUrl && supabaseKey) {
      const { error } = await supabase.from("notes").insert({
        id,
        title: newNote.title,
        content: newNote.content,
        category: newNote.category,
        hashtags: newNote.hashtags,
        image_url: newNote.imageUrl,
        author_name: authorDisplay,
        author_avatar: avatarUrl,
        likes: 1,
        collects: 0,
        tagged_product_name: prodName,
        tagged_product_price: prodPrice,
        comments: [],
      });

      if (error) {
        alert("Database ထဲ သိမ်းမရပါ: " + error.message);
        setSubmitting(false);
        return;
      }
    }

    setNotes((prev) => [newNote, ...prev]);
    setTitle("");
    setContent("");
    setHashtagsInput("");
    setImageFile(null);
    setImagePreview("");
    setProductName("");
    setProductPrice("");
    setSubmitting(false);
    setIsCreateOpen(false);
    setActiveTab("discover");
    setSelectedCategory("All");
  };

  const toggleLike = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const target = notes.find((n) => n.id === id);
    if (!target) return;

    const nextLiked = !target.isLiked;
    const nextLikes = nextLiked ? target.likes + 1 : Math.max(0, target.likes - 1);

    setNotes((prev) =>
      prev.map((note) => {
        if (note.id !== id) return note;
        const updated = { ...note, isLiked: nextLiked, likes: nextLikes };
        if (activeNote?.id === id) setActiveNote(updated);
        return updated;
      })
    );

    if (supabaseUrl && supabaseKey) {
      await supabase.from("notes").update({ likes: nextLikes }).eq("id", id);
    }
  };

  const toggleCollect = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const target = notes.find((n) => n.id === id);
    if (!target) return;

    const nextCollected = !target.isCollected;
    const nextCollects = nextCollected
      ? target.collects + 1
      : Math.max(0, target.collects - 1);

    setNotes((prev) =>
      prev.map((note) => {
        if (note.id !== id) return note;
        const updated = {
          ...note,
          isCollected: nextCollected,
          collects: nextCollects,
        };
        if (activeNote?.id === id) setActiveNote(updated);
        return updated;
      })
    );

    if (supabaseUrl && supabaseKey) {
      await supabase.from("notes").update({ collects: nextCollects }).eq("id", id);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNote || !commentText.trim()) return;

    const newComment: CommentItem = {
      id: Date.now().toString(),
      user: activeUserName,
      text: commentText.trim(),
      time: "Just now",
    };

    const nextComments = [...activeNote.comments, newComment];

    setNotes((prev) =>
      prev.map((note) => {
        if (note.id !== activeNote.id) return note;
        const updated = { ...note, comments: nextComments };
        setActiveNote(updated);
        return updated;
      })
    );
    setCommentText("");

    if (supabaseUrl && supabaseKey) {
      await supabase
        .from("notes")
        .update({ comments: nextComments })
        .eq("id", activeNote.id);
    }
  };

  const handleDeleteNote = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const target = notes.find((n) => n.id === id);

    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (activeNote?.id === id) setActiveNote(null);

    if (supabaseUrl && supabaseKey) {
      await supabase.from("notes").delete().eq("id", id);
      if (target?.imageUrl) {
        const storagePath = extractStorageFilePath(target.imageUrl);
        if (storagePath) {
          await supabase.storage.from("note-images").remove([storagePath]);
        }
      }
    }
  };

  const openOrderModal = (note: Note) => {
    if (!note.taggedProduct) return;
    setOrderConfirmedCode("");
    if (!buyerName && currentUser) {
      setBuyerName(activeUserName);
    }
    setOrderItem({
      productName: note.taggedProduct.name,
      priceMmk: note.taggedProduct.priceMmk,
      sellerName: note.author.name,
    });
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !buyerPhone.trim() || !buyerAddress.trim()) return;
    const code = "MM-" + Math.floor(100000 + Math.random() * 900000);
    setOrderConfirmedCode(code);
  };

  const myNotesList = notes.filter(
    (n) => n.author.name.toLowerCase() === activeUserName.toLowerCase()
  );
  const savedNotesList = notes.filter((n) => n.isCollected);

  const filteredNotes = notes.filter((note) => {
    if (activeTab === "saved" && !note.isCollected) return false;
    const matchesCategory =
      selectedCategory === "All" || note.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      note.title.toLowerCase().includes(q) ||
      note.content.toLowerCase().includes(q) ||
      note.hashtags.some((h) => h.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

  const renderNoteCard = (note: Note) => (
    <article
      key={note.id}
      onClick={() => setActiveNote(note)}
      className="break-inside-avoid bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition cursor-pointer border border-gray-100 relative group"
    >
      {isAdminMode && (
        <button
          onClick={(e) => handleDeleteNote(note.id, e)}
          className="absolute top-2 right-2 z-10 bg-red-600 text-white text-xs font-semibold px-2.5 py-1 rounded-md shadow hover:bg-red-700"
        >
          Delete
        </button>
      )}

      <div className="relative">
        <img
          src={note.imageUrl}
          alt={note.title}
          className="w-full h-auto object-cover"
          loading="lazy"
        />
        {note.taggedProduct && (
          <span className="absolute bottom-2 left-2 bg-black/75 text-white text-xs px-2 py-1 rounded-md">
            🛍️ {note.taggedProduct.priceMmk.toLocaleString()} MMK
          </span>
        )}
      </div>

      <div className="p-3">
        <h2 className="font-semibold text-sm line-clamp-2 leading-snug mb-2">
          {note.title}
        </h2>

        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-1.5 truncate">
            <img
              src={note.author.avatar}
              alt={note.author.name}
              className="w-5 h-5 rounded-full object-cover"
            />
            <span className="truncate">{note.author.name}</span>
          </div>

          <button
            onClick={(e) => toggleLike(note.id, e)}
            className={`flex items-center gap-1 ${
              note.isLiked ? "text-rose-500 font-semibold" : "hover:text-gray-800"
            }`}
          >
            <span>{note.isLiked ? "♥" : "♡"}</span>
            <span>{note.likes}</span>
          </button>
        </div>
      </div>
    </article>
  );

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="sticky top-0 z-20 bg-white border-b border-gray-100 px-4 py-3">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              onClick={() => {
                setActiveTab("discover");
                setSelectedCategory("All");
              }}
              className="bg-rose-500 text-white font-bold px-3 py-1 rounded-full text-sm cursor-pointer"
            >
              RedNote MM
            </span>

            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-full text-xs font-medium">
              <button
                onClick={() => setActiveTab("discover")}
                className={`px-3 py-1 rounded-full transition ${
                  activeTab === "discover"
                    ? "bg-white shadow-sm text-gray-900"
                    : "text-gray-500"
                }`}
              >
                Discover
              </button>
              <button
                onClick={() => setActiveTab("saved")}
                className={`px-3 py-1 rounded-full transition ${
                  activeTab === "saved"
                    ? "bg-white shadow-sm text-gray-900"
                    : "text-gray-500"
                }`}
              >
                Saved ({savedNotesList.length})
              </button>
              <button
                onClick={() => setActiveTab("profile")}
                className={`px-3 py-1 rounded-full transition ${
                  activeTab === "profile"
                    ? "bg-white shadow-sm text-gray-900"
                    : "text-gray-500"
                }`}
              >
                Profile
              </button>
            </div>
          </div>

          {activeTab !== "profile" && (
            <input
              type="text"
              placeholder="ရှာဖွေရန်... (ဥပမာ - ကော်ဖီ, Skincare, #Kalaw)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 min-w-[180px] max-w-md bg-gray-100 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          )}

          <div className="flex items-center gap-2">
            {currentUser ? (
              <button
                onClick={() => setActiveTab("profile")}
                className="text-xs font-medium px-3 py-2 rounded-full border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition truncate max-w-[130px]"
              >
                {activeUserName}
              </button>
            ) : (
              <button
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                  setIsAuthModalOpen(true);
                }}
                className="text-xs font-medium px-3 py-2 rounded-full border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 transition"
              >
                Login / Sign Up
              </button>
            )}

            <button
              onClick={() => setIsAdminMode(!isAdminMode)}
              className={`text-xs font-medium px-3 py-2 rounded-full border transition ${
                isAdminMode
                  ? "bg-amber-500 text-white border-amber-500"
                  : "bg-white text-gray-600 border-gray-200 hover:bg-gray-100"
              }`}
            >
              {isAdminMode ? "Admin: ON" : "Admin"}
            </button>

            <button
              onClick={() => {
                if (currentUser) setAuthorName(activeUserName);
                setIsCreateOpen(true);
              }}
              className="bg-rose-500 hover:bg-rose-600 text-white text-sm font-medium px-4 py-2 rounded-full transition shadow-sm"
            >
              + Post Note
            </button>
          </div>
        </div>

        {activeTab !== "profile" && (
          <div className="max-w-6xl mx-auto flex gap-2 overflow-x-auto pt-3 pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-sm whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? "bg-gray-900 text-white font-medium"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </header>

      {statusMsg && (
        <div className="bg-slate-100 border-b border-slate-200 px-4 py-1.5 text-center text-xs text-slate-700">
          {statusMsg}
        </div>
      )}
      {isAdminMode && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 text-center text-xs text-amber-800">
          Admin Control Mode ဖွင့်ထားပါသည် — Post ကို Delete လုပ်လျှင် Database နှင့် Storage မှပါ တွဲဖျက်ပေးပါမည်။
        </div>
      )}

      {/* PROFILE TAB VIEW */}
      {activeTab === "profile" ? (
        <main className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src="https://i.pravatar.cc/100?img=33"
                alt={activeUserName}
                className="w-16 h-16 rounded-full object-cover border-2 border-rose-200"
              />
              <div>
                <h1 className="text-lg font-bold text-gray-900">{activeUserName}</h1>
                <p className="text-xs text-gray-500">
                  {currentUser
                    ? currentUser.email
                    : "Guest Mode — Account ဝင်ရန် Sign In / Sign Up နှိပ်ပါ"}
                </p>
                <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
                  <span>
                    <b>{myNotesList.length}</b> My Notes
                  </span>
                  <span>
                    <b>{savedNotesList.length}</b> Saved
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {currentUser ? (
                <button
                  onClick={handleSignOut}
                  className="px-4 py-2 rounded-full border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-100 transition"
                >
                  Sign Out
                </button>
              ) : (
                <button
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError("");
                    setIsAuthModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-full bg-rose-500 hover:bg-rose-600 text-xs font-semibold text-white transition"
                >
                  Login / Sign Up
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 border-b pb-3">
            <button
              onClick={() => setProfileSubTab("my-notes")}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                profileSubTab === "my-notes"
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              My Notes ({myNotesList.length})
            </button>
            <button
              onClick={() => setProfileSubTab("saved-notes")}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition ${
                profileSubTab === "saved-notes"
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              Saved Notes ({savedNotesList.length})
            </button>
          </div>

          {profileSubTab === "my-notes" ? (
            myNotesList.length === 0 ? (
              <div className="text-center py-14 text-gray-400 bg-white rounded-2xl border border-gray-100">
                <p className="text-sm mb-2">
                  <b>{activeUserName}</b> နာမည်နဲ့ တင်ထားတဲ့ Post မရှိသေးပါ
                </p>
                <button
                  onClick={() => setIsCreateOpen(true)}
                  className="text-rose-500 text-sm font-medium underline"
                >
                  + Post Note တင်ကြည့်ပါ
                </button>
              </div>
            ) : (
              <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4 space-y-3 sm:space-y-4">
                {myNotesList.map(renderNoteCard)}
              </div>
            )
          ) : savedNotesList.length === 0 ? (
            <div className="text-center py-14 text-gray-400 bg-white rounded-2xl border border-gray-100">
              <p className="text-sm">Save လုပ်ထားတဲ့ Post မရှိသေးပါ</p>
            </div>
          ) : (
            <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4 space-y-3 sm:space-y-4">
              {savedNotesList.map(renderNoteCard)}
            </div>
          )}
        </main>
      ) : (
        <main className="max-w-6xl mx-auto p-3 sm:p-5">
          {loading ? (
            <div className="text-center py-20 text-sm text-gray-400">
              Loading notes...
            </div>
          ) : filteredNotes.length === 0 ? (
            <div className="text-center py-20 text-gray-400">
              <p className="text-base mb-2">Post မတွေ့သေးပါ</p>
              <button
                onClick={() => setIsCreateOpen(true)}
                className="text-rose-500 text-sm font-medium underline"
              >
                ပထမဆုံး Post ကို ကိုယ်တိုင်တင်ကြည့်ပါ
              </button>
            </div>
          ) : (
            <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 sm:gap-4 space-y-3 sm:space-y-4">
              {filteredNotes.map(renderNoteCard)}
            </div>
          )}
        </main>
      )}

      {/* AUTH MODAL (LOGIN / SIGN UP) */}
      {isAuthModalOpen && (
        <div
          onClick={() => setIsAuthModalOpen(false)}
          className="fixed inset-0 z-40 bg-black/65 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError("");
                  }}
                  className={`text-sm font-bold px-3 py-1 rounded-full ${
                    authMode === "login"
                      ? "bg-rose-500 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthError("");
                  }}
                  className={`text-sm font-bold px-3 py-1 rounded-full ${
                    authMode === "signup"
                      ? "bg-rose-500 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  Sign Up
                </button>
              </div>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            {authError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-3">
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === "signup" && (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Display Name (ပြသမည့် နာမည်)
                  </label>
                  <input
                    type="text"
                    value={authDisplayName}
                    onChange={(e) => setAuthDisplayName(e.target.value)}
                    placeholder="ဥပမာ - Deng Liu"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="အနည်းဆုံး ၆ လုံး"
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-full text-sm transition"
              >
                {authLoading
                  ? "Please wait..."
                  : authMode === "login"
                  ? "Sign In (ဝင်မည်)"
                  : "Create Account (အကောင့်ဖွင့်မည်)"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CREATE POST MODAL */}
      {isCreateOpen && (
        <div
          onClick={() => setIsCreateOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 flex items-center justify-center p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handlePublishNote}
            className="bg-white rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-lg">Post အသစ်တင်ရန် (Create Note)</h3>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="text-gray-400 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                ၁။ ပုံရွေးပါ (Required) *
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                required
                className="block w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-rose-50 file:text-rose-600 hover:file:bg-rose-100"
              />
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="mt-2 h-40 w-full object-cover rounded-xl border"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  တင်သူနာမည်
                </label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm"
                  placeholder="Your Name"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Category ရွေးပါ
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
                >
                  {CATEGORIES.filter((c) => c !== "All").map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                ၂။ ခေါင်းစဉ် (Title) *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="ဥပမာ - ရန်ကုန်မှာ စားလို့အကောင်းဆုံး မုန့်ဟင်းခါးဆိုင်..."
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                ၃။ အသေးစိတ် အကြောင်းအရာ
              </label>
              <textarea
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="ကိုယ့်အတွေ့အကြုံ၊ လိပ်စာ သို့မဟုတ် Review အသေးစိတ် ရေးပါ..."
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">
                ၄။ Hashtags (Space ခြားပြီး ရေးပါ)
              </label>
              <input
                type="text"
                value={hashtagsInput}
                onChange={(e) => setHashtagsInput(e.target.value)}
                placeholder="#Yangon #FoodReview #Skincare"
                className="w-full border rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="bg-gray-50 p-3 rounded-xl space-y-2 border">
              <p className="text-xs font-semibold text-gray-700">
                🛍️ ပစ္စည်းတွဲရောင်းလိုပါက (Optional)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="ပစ္စည်းနာမည်"
                  className="border rounded-lg px-3 py-1.5 text-sm bg-white"
                />
                <input
                  type="number"
                  value={productPrice}
                  onChange={(e) => setProductPrice(e.target.value)}
                  placeholder="ဈေးနှုန်း (MMK)"
                  className="border rounded-lg px-3 py-1.5 text-sm bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white font-semibold py-2.5 rounded-full transition"
            >
              {submitting ? "Uploading & Saving..." : "Publish Note (တင်မည်)"}
            </button>
          </form>
        </div>
      )}

      {/* SPLIT-VIEW POST DETAIL MODAL */}
      {activeNote && (
        <div
          onClick={() => setActiveNote(null)}
          className="fixed inset-0 z-30 bg-black/60 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-2 max-h-[90vh]"
          >
            <div className="bg-black flex items-center justify-center">
              <img
                src={activeNote.imageUrl}
                alt={activeNote.title}
                className="max-h-[45vh] md:max-h-[85vh] w-full object-contain"
              />
            </div>

            <div className="p-5 flex flex-col justify-between overflow-y-auto">
              <div>
                <div className="flex items-center justify-between mb-4 pb-3 border-b">
                  <div className="flex items-center gap-2">
                    <img
                      src={activeNote.author.avatar}
                      alt={activeNote.author.name}
                      className="w-8 h-8 rounded-full"
                    />
                    <span className="font-semibold text-sm">
                      {activeNote.author.name}
                    </span>
                  </div>
                  <button
                    onClick={() => setActiveNote(null)}
                    className="text-gray-400 hover:text-gray-700 text-lg"
                  >
                    ✕
                  </button>
                </div>

                <h3 className="text-lg font-bold mb-2">{activeNote.title}</h3>
                <p className="text-sm text-gray-700 leading-relaxed mb-3">
                  {activeNote.content}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {activeNote.hashtags.map((tag, idx) => (
                    <span key={idx} className="text-xs text-blue-600 font-medium">
                      {tag}
                    </span>
                  ))}
                </div>

                {activeNote.taggedProduct && (
                  <div className="bg-rose-50 border border-rose-100 rounded-xl p-3 flex items-center justify-between mb-4">
                    <div>
                      <p className="text-xs text-rose-600 font-medium">
                        Tagged Product
                      </p>
                      <p className="text-sm font-semibold">
                        {activeNote.taggedProduct.name}
                      </p>
                      <p className="text-sm font-bold text-gray-900">
                        {activeNote.taggedProduct.priceMmk.toLocaleString()} MMK
                      </p>
                    </div>
                    <button
                      onClick={() => openOrderModal(activeNote)}
                      className="bg-rose-500 text-white text-xs font-semibold px-3 py-2 rounded-lg hover:bg-rose-600"
                    >
                      Order Now
                    </button>
                  </div>
                )}

                <div className="border-t pt-3 mt-3">
                  <p className="text-xs font-semibold text-gray-500 mb-2">
                    Comments ({activeNote.comments.length})
                  </p>
                  <div className="space-y-2 max-h-36 overflow-y-auto mb-3">
                    {activeNote.comments.length === 0 ? (
                      <p className="text-xs text-gray-400">မှတ်ချက် မရှိသေးပါ</p>
                    ) : (
                      activeNote.comments.map((c) => (
                        <div
                          key={c.id}
                          className="bg-gray-50 rounded-lg p-2 text-xs"
                        >
                          <span className="font-semibold mr-1.5">{c.user}:</span>
                          <span className="text-gray-700">{c.text}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t space-y-2">
                <div className="flex items-center gap-4 text-sm">
                  <button
                    onClick={() => toggleLike(activeNote.id)}
                    className={`flex items-center gap-1 font-medium ${
                      activeNote.isLiked ? "text-rose-500" : "text-gray-600"
                    }`}
                  >
                    <span>{activeNote.isLiked ? "♥" : "♡"}</span>
                    <span>{activeNote.likes}</span>
                  </button>

                  <button
                    onClick={() => toggleCollect(activeNote.id)}
                    className={`flex items-center gap-1 font-medium ${
                      activeNote.isCollected ? "text-amber-500" : "text-gray-600"
                    }`}
                  >
                    <span>{activeNote.isCollected ? "★" : "☆"}</span>
                    <span>Save ({activeNote.collects})</span>
                  </button>
                </div>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Comment ရေးရန်..."
                    className="flex-1 bg-gray-100 rounded-full px-3 py-1.5 text-xs focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="bg-gray-900 text-white text-xs px-3 py-1.5 rounded-full"
                  >
                    Send
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ORDER CHECKOUT MODAL */}
      {orderItem && (
        <div
          onClick={() => setOrderItem(null)}
          className="fixed inset-0 z-40 bg-black/65 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base">ပစ္စည်းမှာယူရန် (Order Checkout)</h3>
              <button
                type="button"
                onClick={() => setOrderItem(null)}
                className="text-gray-400 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="bg-rose-50 rounded-xl p-3 text-xs space-y-1">
              <p className="font-semibold text-gray-900 text-sm">
                {orderItem.productName}
              </p>
              <p className="text-rose-600 font-bold text-sm">
                {orderItem.priceMmk.toLocaleString()} MMK
              </p>
              <p className="text-gray-500">ရောင်းချသူ - {orderItem.sellerName}</p>
            </div>

            {orderConfirmedCode ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center space-y-2">
                <p className="text-emerald-700 font-bold text-sm">
                  မှာယူမှု အတည်ပြုပြီးပါပြီ ✓
                </p>
                <p className="text-xs text-gray-600">
                  Order Code: <b>{orderConfirmedCode}</b>
                </p>
                <p className="text-xs text-gray-500">
                  Payment: {paymentMethod} — {buyerPhone}
                </p>
                <button
                  onClick={() => setOrderItem(null)}
                  className="mt-2 bg-gray-900 text-white text-xs font-semibold px-4 py-2 rounded-full"
                >
                  ပြီးပါပြီ
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmOrder} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    ဝယ်ယူသူ နာမည် *
                  </label>
                  <input
                    type="text"
                    required
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="ဥပမာ - Ko Min"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    ဖုန်းနံပါတ် *
                  </label>
                  <input
                    type="tel"
                    required
                    value={buyerPhone}
                    onChange={(e) => setBuyerPhone(e.target.value)}
                    placeholder="09xxxxxxxxx"
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    ပို့ဆောင်ရမည့် လိပ်စာ *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={buyerAddress}
                    onChange={(e) => setBuyerAddress(e.target.value)}
                    placeholder="မြို့နယ်၊ လမ်း၊ အိမ်အမှတ်..."
                    className="w-full border rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    ငွေပေးချေမှု စနစ်
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full border rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    <option value="KBZPay">KBZPay</option>
                    <option value="WavePay">WavePay</option>
                    <option value="Cash on Delivery">Cash on Delivery (ပစ္စည်းရောက် ငွေရှင်း)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full bg-rose-500 hover:bg-rose-600 text-white font-semibold py-2.5 rounded-full text-sm transition"
                >
                  Confirm Order (မှာယူမည်)
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
