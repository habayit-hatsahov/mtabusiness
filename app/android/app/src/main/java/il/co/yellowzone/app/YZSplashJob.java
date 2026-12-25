package il.co.yellowzone.app;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/**
 * §1038 – פעם ביום, גם כשהאפליקציה סגורה: תמונת הפתיחה של היום יורדת לטלפון. כך מי שפותח אחרי חודש רואה מיד
 * את התמונה המעודכנת. קריאה אחת קטנה (settings/splashScreen), ותמונה רק אם היא התחלפה.
 */
public class YZSplashJob extends JobService {
    private static final int ID = 1038;

    static void schedule(Context c) {
        try {
            JobScheduler s = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (s == null || s.getPendingJob(ID) != null) return;
            s.schedule(new JobInfo.Builder(ID, new ComponentName(c, YZSplashJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(24L * 3600 * 1000)
                .setPersisted(true)   // ממשיך גם אחרי הדלקה מחדש של הטלפון (RECEIVE_BOOT_COMPLETED)
                .build());
        } catch (Exception ignored) { }   // בלי רענון ברקע הכול עובד כרגיל, הרשימה מתעדכנת בפתיחה
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        final Context c = getApplicationContext();
        new Thread(() -> {
            YZSplash.refresh(c);
            jobFinished(params, false);   // נכשל? מחר שוב
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) { return false; }
}
