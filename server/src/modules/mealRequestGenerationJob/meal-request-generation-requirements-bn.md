# অটোমেশন--১: পরদিনের Meal Request স্বয়ংক্রিয়ভাবে তৈরি

## ১. উদ্দেশ্য

প্রতিদিন নির্ধারিত automation run-এ প্রতিটি Tenant ও Meal Session-এর সক্রিয়
সদস্যদের সংরক্ষিত Meal Preference দেখে **পরদিনের Meal Request** তৈরি করতে
হবে। এই অটোমেশনের একমাত্র কাজ Request তৈরি করা। এটি কোনো Request approve
করবে না এবং কোনো Meal Entry তৈরি করবে না।

## ২. মূল ব্যবসায়িক নিয়ম

1.  শুধু সক্রিয় Tenant-এর সদস্যদের বিবেচনা করতে হবে।
2.  শুধু সংশ্লিষ্ট Meal Session-এ অন্তর্ভুক্ত এবং automation-এর জন্য eligible
    সদস্যদের বিবেচনা করতে হবে।
3.  সদস্যের সক্রিয় Meal Preference অনুযায়ী পরদিন কোন Meal (যেমন Breakfast,
    Lunch, Dinner) `ON` আছে, তা নির্ধারণ করতে হবে।
4.  `ON` থাকা প্রতিটি প্রযোজ্য Meal-এর জন্য পরদিনের একটি `PENDING` Meal
    Request তৈরি করতে হবে।
5.  Preference `OFF`, অনুপস্থিত, নিষ্ক্রিয় বা প্রযোজ্য নয়---এমন Meal-এর জন্য
    Request তৈরি করা যাবে না।
6.  একই সদস্য, Tenant, Meal Session, Target Date ও Meal-এর জন্য একাধিক
    Request তৈরি করা যাবে না।
7.  Request তৈরি হওয়ার পর সেটি `PENDING` থাকবে। Approval automation চালু
    না হওয়া পর্যন্ত সেটি Pending-ই থাকবে।
8.  নতুন Request Planning-এ দৃশ্যমান হতে হবে, যাতে Manager/অনুমোদিত
    ব্যবহারকারী পরদিনের Meal Plan দেখতে পারেন।
9.  Generation automation কখনো Pending Request approve করবে না, Meal
    Entry তৈরি করবে না এবং Approval-এর কাজ নিজের মধ্যে চালাবে না।

## ৩. তারিখ ও সময় নির্ধারণ

1.  Application-এর business timezone হবে `Asia/Dhaka`।
2.  Target Date নির্ধারণ করতে হবে Dhaka-এর application calendar
    অনুযায়ী---server-এর local timezone বা UTC date সরাসরি ধরে নয়।
3.  প্রতিদিনের generation schedule যে সময়ে নির্ধারিত থাকবে, সেই run-এর জন্য
    Target Date হবে Dhaka calendar অনুযায়ী পরদিন।
4.  UTC timestamp সংরক্ষণ করা যেতে পারে, কিন্তু business date/Target Date
    নির্ধারণে `Asia/Dhaka`-এর calendar date ব্যবহার করতে হবে।
5.  Server UTC-তে চললেও, অথবা server-এর timezone পরিবর্তিত হলেও, Target
    Date যেন এক দিন আগে/পরে না হয়ে যায়।
6.  Daylight-saving বা timezone conversion-এর কারণে duplicate বা skipped
    target date হওয়া চলবে না।

## ৪. Scope ও Isolation

প্রতিটি কাজ অবশ্যই নিচের scope মেনে চলবে:

-   `tenantId`
-   `mealSessionId`
-   `targetDate`
-   প্রযোজ্য member ও meal

এক Tenant বা Meal Session-এর Request অন্য Tenant বা Session-এ
তৈরি/পরিবর্তন করা যাবে না। একাধিক Tenant ও Session থাকলে প্রতিটির কাজ
আলাদা scope-এ সম্পন্ন করতে হবে।

## ৫. Reliability ও Duplicate প্রতিরোধ

1.  একই Target Date-এর generation job একাধিকবার চালু হলেও ফলাফল একই থাকতে
    হবে (idempotent)।
2.  একই সময়ে একাধিক worker বা scheduler run হলেও duplicate Request তৈরি
    করা যাবে না।
3.  Database-level unique constraint/index দিয়ে duplicate প্রতিরোধ নিশ্চিত
    করতে হবে; শুধু application-level check যথেষ্ট নয়।
4.  Batch processing ব্যবহার করতে হবে, যাতে অনেক সদস্য থাকলেও সব সদস্য
    একবারে memory-তে load করতে না হয়।
5.  প্রতিটি batch-এর write transaction-safe হতে হবে।
6.  Worker crash/restart হলে অসমাপ্ত কাজ নিরাপদে resume বা retry করতে
    হবে।
7.  Retry-এর কারণে আগে তৈরি হওয়া Request duplicate বা অপ্রত্যাশিতভাবে
    পরিবর্তিত হওয়া চলবে না।
8.  একটি batch ব্যর্থ হলে অন্য সম্পন্ন batch-এর data নষ্ট করা যাবে না।
9.  Job status, processed count, created count, skipped count ও error
    information পর্যবেক্ষণযোগ্য হতে হবে।

## ৬. Notification ও Realtime

1.  Request তৈরি হওয়ার পর প্রয়োজনীয় notification তৈরি/queue করতে
    হবে---প্রকল্পের বিদ্যমান notification policy অনুযায়ী।
2.  Notification বা realtime event ব্যর্থ হলে Request creation rollback
    করে data হারানো যাবে না।
3.  একই Request-এর জন্য retry-তে duplicate notification তৈরি হওয়া যাবে
    না।
4.  Planning ও সংশ্লিষ্ট client query/cache যেন নতুন Request তৈরি হওয়ার পর
    refresh/update হতে পারে।

## ৭. যেসব কাজ এই Automation করবে না

-   Pending Request approve করবে না।
-   Meal Entry তৈরি করবে না।
-   Approval-এর জন্য Preference আবার পড়ে নতুন Request তৈরি করবে না।
-   অন্য দিনের Request তৈরি করবে না।
-   বন্ধ/অকার্যকর Meal Session-এর জন্য Request তৈরি করবে না।
-   অন্য Tenant-এর সদস্য বা Preference ব্যবহার করবে না।

## ৮. সফলতার শর্ত

এই Automation সঠিকভাবে কাজ করছে বলা যাবে, যদি:

-   Dhaka calendar অনুযায়ী পরদিনের সঠিক Target Date তৈরি হয়।
-   শুধু eligible সদস্যের `ON` Meal-এর জন্য Request তৈরি হয়।
-   সব তৈরি Request-এর status `PENDING` থাকে।
-   Request Planning-এ দেখা যায়।
-   একই automation একাধিকবার বা retry-তে চালালেও duplicate না হয়।
-   বড় সংখ্যক সদস্য batch-এ প্রক্রিয়াকৃত হয়।
-   Worker restart/crash-এর পর কাজ নিরাপদে শেষ হয়।
-   Tenant ও Meal Session-এর data isolation বজায় থাকে।
-   Generation worker কোনো Approval বা Meal Entry operation না করে।
