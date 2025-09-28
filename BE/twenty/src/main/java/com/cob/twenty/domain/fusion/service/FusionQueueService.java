package com.cob.twenty.domain.fusion.service;

import com.cob.twenty.domain.fusion.dto.FusionJobRequest;
import com.cob.twenty.domain.fusion.dto.FusionJobStatus;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;

@Slf4j
@Service
public class FusionQueueService {

    private final BlockingQueue<FusionJobRequest> jobQueue = new LinkedBlockingQueue<>();
    private final ConcurrentHashMap<String, FusionJobStatus> jobStatusMap = new ConcurrentHashMap<>();

    // -------------------- Submitters --------------------

    public String submitFusionJob(Long animalId1, Long animalId2, Long userId) {
        String jobId = UUID.randomUUID().toString();
        long now = System.currentTimeMillis();

        FusionJobRequest jobRequest = new FusionJobRequest();
        jobRequest.setJobId(jobId);
        jobRequest.setAnimalId1(animalId1);
        jobRequest.setAnimalId2(animalId2);
        jobRequest.setRequestType("ID_BASED");
        jobRequest.setUserId(userId);

        FusionJobStatus st = new FusionJobStatus();
        st.setJobId(jobId);
        st.setStatus("PENDING");
        st.setUserId(userId);
        st.setCreatedAt(now);
        st.setUpdatedAt(now);

        jobStatusMap.put(jobId, st);

        if (safeOffer(jobRequest)) {
            log.info("Fusion job submitted: {}", jobId);
        } else {
            st.setStatus("FAILED");
            st.setErrorMessage("Failed to submit job to queue");
            st.setUpdatedAt(System.currentTimeMillis());
            log.error("Failed to submit fusion job: {}", jobId);
        }
        return jobId;
    }

    public String submitFusionJobFromImages(String imageData1, String imageData2, Long userId) {
        String jobId = UUID.randomUUID().toString();
        long now = System.currentTimeMillis();

        FusionJobRequest jobRequest = new FusionJobRequest();
        jobRequest.setJobId(jobId);
        jobRequest.setImageData1(imageData1);
        jobRequest.setImageData2(imageData2);
        jobRequest.setRequestType("IMAGE_BASED");
        jobRequest.setUserId(userId);

        FusionJobStatus st = new FusionJobStatus();
        st.setJobId(jobId);
        st.setStatus("PENDING");
        st.setUserId(userId);
        st.setCreatedAt(now);
        st.setUpdatedAt(now);

        jobStatusMap.put(jobId, st);

        if (safeOffer(jobRequest)) {
            log.info("Image-based fusion job submitted: {}", jobId);
        } else {
            st.setStatus("FAILED");
            st.setErrorMessage("Failed to submit job to queue");
            st.setUpdatedAt(System.currentTimeMillis());
            log.error("Failed to submit image-based fusion job: {}", jobId);
        }
        return jobId;
    }

    // -------------------- Status Updaters --------------------

    public void updateJobStatusWithGlbAndKeypoints(
        String jobId,
        String status,
        String glb1Base64,
        String glb2Base64,
        String keypoints1Json,
        String keypoints2Json,
        String errorMessage
    ) {
        FusionJobStatus st = jobStatusMap.get(jobId);
        if (st != null) {
            st.setStatus(status);
            st.setGlb1Base64(glb1Base64);
            st.setGlb2Base64(glb2Base64);
            st.setKeypoints1Json(keypoints1Json);
            st.setKeypoints2Json(keypoints2Json);
            st.setErrorMessage(errorMessage);
            st.setUpdatedAt(System.currentTimeMillis());
            log.info("Job status updated: {} -> {}", jobId, status);
        }
    }

    public void updateJobStatus(String jobId, String status, String result, Long resultAnimalId, String errorMessage) {
        FusionJobStatus st = jobStatusMap.get(jobId);
        if (st != null) {
            st.setStatus(status);
            st.setResult(result);
            st.setResultAnimalId(resultAnimalId);
            st.setErrorMessage(errorMessage);
            st.setUpdatedAt(System.currentTimeMillis());
            log.info("Job status updated: {} -> {}", jobId, status);
        }
    }

    public void updateGlb1Ready(String jobId, String glb1Base64) {
        FusionJobStatus st = jobStatusMap.get(jobId);
        if (st != null) {
            st.setGlb1Base64(glb1Base64);
            st.setGlb1Ready(true);
            // 상태 전이는 GLB2 유무에 따라
            st.setStatus(st.isGlb2Ready() ? "WAITING_FOR_KEYPOINTS" : "GLB1_READY");
            st.setUpdatedAt(System.currentTimeMillis());
            log.info("GLB1 ready for job: {}", jobId);
        }
    }

    public void updateGlb2Ready(String jobId, String glb2Base64) {
        FusionJobStatus st = jobStatusMap.get(jobId);
        if (st != null) {
            st.setGlb2Base64(glb2Base64);
            st.setGlb2Ready(true);
            st.setStatus(st.isGlb1Ready() ? "WAITING_FOR_KEYPOINTS" : "GLB2_READY");
            st.setUpdatedAt(System.currentTimeMillis());
            log.info("GLB2 ready for job: {}", jobId);
        }
    }

    // -------------------- Keypoint Fusion Enqueue --------------------

    /**
     * 프론트에서 키포인트를 보낼 때 호출.
     * - 저장된 GLB가 둘 다 있을 때만 KEYPOINT_FUSION 작업을 큐에 넣습니다.
     * - 없으면 상태만 전이하고 리턴합니다.
     */
    public void processKeypointFusion(String jobId, String keypoints1Json, String keypoints2Json) {
        FusionJobStatus st = jobStatusMap.get(jobId);
        if (st == null) {
            log.warn("processKeypointFusion: job not found {}", jobId);
            return;
        }

        // 입력 저장
        st.setKeypoints1Json(keypoints1Json);
        st.setKeypoints2Json(keypoints2Json);
        st.setUpdatedAt(System.currentTimeMillis());

        // 유효성 체크: GLB 두 개 + 키포인트 두 개
        boolean hasGlbs = hasBothGlbs(st);
        boolean hasKps = hasBothKeypoints(st);

        if (!hasGlbs && !hasKps) {
            st.setStatus("WAITING_FOR_GLB_AND_KEYPOINTS");
            st.setErrorMessage("Missing GLBs and keypoints");
            log.warn("Job {} waiting: missing GLBs and keypoints", jobId);
            return;
        }
        if (!hasGlbs) {
            st.setStatus("WAITING_FOR_GLB");
            st.setErrorMessage("Missing GLB data");
            log.warn("Job {} waiting: missing GLBs", jobId);
            return;
        }
        if (!hasKps) {
            st.setStatus("WAITING_FOR_KEYPOINTS");
            st.setErrorMessage("Missing keypoints");
            log.warn("Job {} waiting: missing keypoints", jobId);
            return;
        }

        // 모두 갖췄으면 KEYPOINT_FUSION 작업 생성 (GLB Base64를 함께 싣는다!)
        FusionJobRequest jobRequest = new FusionJobRequest();
        jobRequest.setJobId(jobId);
        jobRequest.setRequestType("KEYPOINT_FUSION");
        jobRequest.setUserId(st.getUserId());
        jobRequest.setGlbData1(st.getGlb1Base64());
        jobRequest.setGlbData2(st.getGlb2Base64());
        jobRequest.setKeypoints1Json(st.getKeypoints1Json());
        jobRequest.setKeypoints2Json(st.getKeypoints2Json());

        if (safeOffer(jobRequest)) {
            st.setStatus("PROCESSING_FUSION");
            st.setErrorMessage(null);
            st.setUpdatedAt(System.currentTimeMillis());
            log.info("Keypoint fusion job submitted: {}", jobId);
        } else {
            st.setStatus("FAILED");
            st.setErrorMessage("Failed to submit keypoint fusion to queue");
            st.setUpdatedAt(System.currentTimeMillis());
            log.error("Failed to submit keypoint fusion job: {}", jobId);
        }
    }

    // -------------------- Queue / Status Accessors --------------------

    public FusionJobRequest takeJob() throws InterruptedException {
        return jobQueue.take(); // Blocking
    }

    public FusionJobStatus getJobStatus(String jobId) {
        return jobStatusMap.get(jobId);
    }

    // -------------------- Helpers --------------------

    private boolean safeOffer(FusionJobRequest req) {
        try {
            return jobQueue.offer(req);
        } catch (Exception e) {
            log.error("Queue offer failed for jobId={}", req.getJobId(), e);
            return false;
        }
    }

    private boolean hasBothGlbs(FusionJobStatus st) {
        return !isBlank(st.getGlb1Base64()) && !isBlank(st.getGlb2Base64());
    }

    private boolean hasBothKeypoints(FusionJobStatus st) {
        return !isBlank(st.getKeypoints1Json()) && !isBlank(st.getKeypoints2Json());
    }

    private boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
