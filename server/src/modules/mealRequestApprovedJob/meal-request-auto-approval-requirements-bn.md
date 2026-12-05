# অটোমেশন--২: Magrib-এর ৫ মিনিট পর আজকের Pending Meal Request স্বয়ংক্রিয়ভাবে Approve

## ১. উদ্দেশ্য

প্রতিদিন `Asia/Dhaka` timezone অনুযায়ী Magrib-এর সময়ের **৫ মিনিট পর**
সংশ্লিষ্ট দিনের আগে থেকেই তৈরি থাকা eligible `PENDING` Meal Request
স্বয়ংক্রিয়ভাবে approve করতে হবে। Approval automation-এর কাজ হলো বিদ্যমান
Request approve করা, প্রয়োজনীয় Meal Entry তৈরি করা এবং সংশ্লিষ্ট
notification পাঠানো।

এই automation নিজে নতুন Meal Request তৈরি করবে না এবং Member Preference
পড়ে Request generate করবে না।

## ২. মূল ব্যবসায়িক নিয়ম

1.  প্রতিদিনের automation run-এর Target Meal Date হবে Dhaka calendar
    অনুযায়ী **আজকের তারিখ**।
2.  ঐ Target Date-এর জন্য আগে থেকে তৈরি থাকা eligible `PENDING` Meal
    Request খুঁজতে হবে।
3.  শুধু নির্ধারিত Tenant ও Meal Session-এর Request process করতে হবে।
4.  প্রতিটি eligible Pending Request অনুমোদনের বিদ্যমান business rules ও
    validation মেনে approve করতে হবে।
5.  সফল approval-এর পর সংশ্লিষ্ট Meal Entry তৈরি করতে হবে।
6.  Approval সম্পন্ন হলে সংশ্লিষ্ট notification তৈরি/পাঠাতে হবে এবং
    client-এর realtime update নিশ্চিত করতে হবে।
7.  Request ইতোমধ্যে approved, cancelled, rejected বা অন্য terminal
    status-এ থাকলে পুনরায় approve করা যাবে না।
8.  একই Request-এর জন্য একাধিক Meal Entry বা duplicate approval
    notification তৈরি করা যাবে না।
9.  আজকের Request না থাকলে job সফলভাবে zero processed/zero approved
    ফলাফল দিতে পারবে; শুধু Request না থাকার কারণে job failure দেখানো যাবে
    না।

## ৩. Magrib Schedule ও Timezone

1.  Business timezone অবশ্যই `Asia/Dhaka` হবে।
2.  প্রতিদিনের run time হবে ঐ দিনের Magrib time + **৫ মিনিট**।
3.  Magrib time নির্ধারণে প্রকল্পে ব্যবহৃত বিদ্যমান নির্ভরযোগ্য
    prayer-time/configuration source এবং তার location/settings অনুসরণ
    করতে হবে।
4.  Server timezone, database timezone বা UTC offset ধরে স্থিরভাবে Magrib
    time হিসাব করা যাবে না।
5.  Magrib time ও Target Date---দুটিই Dhaka application calendar অনুযায়ী
    নির্ধারণ করতে হবে।
6.  UTC timestamp database-এ রাখা হলেও, কোন দিনের Magrib schedule এবং
    কোন দিনের Request approve হবে তা `Asia/Dhaka` অনুযায়ী নির্ধারিত হতে
    হবে।
7.  Server UTC timezone-এ চললেও Magrib+5 schedule ভুল দিনে বা ভুল সময়ে
    trigger হওয়া চলবে না।
8.  Scheduler restart বা সাময়িক downtime হলে missed run শনাক্ত করে
    catch-up করতে হবে। Catch-up করলে একবারে অনির্দিষ্ট সংখ্যক দিনের Request
    approve না করে নির্ধারিত নীতি অনুযায়ী প্রতিটি missed Target Date
    আলাদাভাবে process করতে হবে।
9.  একই Target Date-এর approval job একাধিকবার trigger হলেও duplicate
    approval হবে না।

## ৪. Generation Automation থেকে সম্পূর্ণ আলাদা দায়িত্ব

1.  Approval worker শুধু আগে থেকে থাকা Request approve করবে।
2.  Approval worker কোনো Member Preference পড়ে নতুন Request তৈরি করবে না।
3.  Approval worker-এর মধ্যে Request generation service/function call করা
    যাবে না।
4.  পরদিনের Request যদি Generation automation তৈরি করে থাকে, সেটি
    পরদিনের Magrib+5-এর আগে `PENDING` থাকবে।
5.  আজকের Magrib+5 run শুধু আজকের Target Date-এর eligible Pending Request
    approve করবে; আগামীকালের Request approve করা যাবে না।
6.  Generation ও Approval-এর scheduler, worker, job state এবং processing
    responsibility আলাদা থাকতে হবে।

## ৫. Approval-এর পর Meal Entry ও Notification

1.  Approval এবং সংশ্লিষ্ট Meal Entry creation-এর মধ্যে data consistency
    বজায় রাখতে হবে।
2.  একই Request-এর জন্য একাধিক Meal Entry তৈরি করা যাবে না।
3.  Transaction বা বিদ্যমান consistency mechanism ব্যবহার করে Request
    status ও Meal Entry creation নিরাপদ করতে হবে।
4.  Notification পাঠানোর আগে approval সফল হয়েছে কি না নিশ্চিত করতে হবে।
5.  Notification/realtime delivery ব্যর্থ হলে approved Request বা Meal
    Entry হারিয়ে ফেলা যাবে না; retry করার ব্যবস্থা থাকতে হবে।
6.  Retry-তে duplicate notification বা duplicate realtime side effect
    যেন না হয়।
7.  সংশ্লিষ্ট Planning, Meal Request ও Meal Entry client data/query
    সঠিকভাবে refresh/update হতে হবে।

## ৬. Scale, Concurrency ও Recovery

1.  অনেক Request থাকলেও সব Pending Request একবারে memory-তে load করে
    process করা যাবে না।
2.  Bounded batch ও keyset pagination ব্যবহার করে process করতে হবে।
3.  Concurrent worker যেন একই Request একই সময়ে approve না করে; row lock,
    lease বা প্রকল্পের বিদ্যমান concurrency-control mechanism ব্যবহার করতে
    হবে।
4.  Job retry ও worker restart নিরাপদ হতে হবে।
5.  Batch failure হলে আগের সফল batch-এর কাজ duplicate বা corrupt হওয়া
    চলবে না।
6.  Job progress-এ Target Date, Tenant/Session scope, processed,
    approved, skipped, failed এবং retry information দেখা যেতে হবে।
7.  কোনো Request validation/business rule-এ আটকে গেলে সেটি নীরবে বাদ না
    দিয়ে যথাযথভাবে log/report করতে হবে।

## ৭. Manual Approval-এর সঙ্গে সামঞ্জস্য

1.  Automation চলার আগে কোনো Request manual approve হয়ে গেলে automation
    সেটিকে আবার approve করবে না।
2.  Automation ও manual approval একই Request নিয়ে concurrent কাজ করলেও
    duplicate Meal Entry বা inconsistent status তৈরি হওয়া চলবে না।
3.  বিদ্যমান role permission, approval policy এবং Tenant/Meal Session
    isolation অপরিবর্তিত রাখতে হবে।

## ৮. যেসব কাজ এই Automation করবে না

-   নতুন Meal Request generate করবে না।
-   Member Preference পড়ে Request তৈরি করবে না।
-   আগামীকালের Request approve করবে না।
-   Magrib+5-এর আগে স্বাভাবিক scheduled run-এ আজকের Request approve করবে
    না।
-   অন্য Tenant বা Meal Session-এর Request process করবে না।
-   ইতোমধ্যে approved বা terminal status-এর Request পুনরায় approve করবে
    না।

## ৯. সফলতার শর্ত

এই Automation সঠিকভাবে কাজ করছে বলা যাবে, যদি:

-   প্রতিদিন Dhaka timezone অনুযায়ী Magrib+5-এ run হয়।
-   শুধু আজকের Target Date-এর আগে থেকে থাকা eligible `PENDING` Request
    approve হয়।
-   পরদিনের Request Pending থাকে এবং আগেভাগে approve না হয়।
-   সফল approval-এর পর সঠিক Meal Entry তৈরি হয়।
-   সংশ্লিষ্ট notification ও realtime update হয়।
-   Retry, duplicate trigger, concurrent worker ও restart-এর পরও
    duplicate approval/Meal Entry না হয়।
-   Server UTC হলেও schedule ও Target Date সঠিক থাকে।
-   Missed run recovery নির্ধারিত নিয়মে কাজ করে।
-   Approval worker কোনো Request generation operation না করে।
-   বিদ্যমান role permission ও Tenant/Meal Session isolation অক্ষুণ্ণ থাকে।
