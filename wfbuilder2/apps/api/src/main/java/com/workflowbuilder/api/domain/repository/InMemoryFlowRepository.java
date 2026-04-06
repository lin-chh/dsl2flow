package com.workflowbuilder.api.domain.repository;

import com.workflowbuilder.api.domain.entity.FlowEntity;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory implementation of FlowRepository.
 * Suitable for development and testing.
 * Can be easily replaced with JPA implementation for production.
 */
@Repository
public class InMemoryFlowRepository implements FlowRepository {

    private final Map<String, FlowEntity> flows = new ConcurrentHashMap<>();

    @Override
    public List<FlowEntity> findAll() {
        return new ArrayList<>(flows.values());
    }

    @Override
    public Optional<FlowEntity> findById(String id) {
        return Optional.ofNullable(flows.get(id));
    }

    @Override
    public boolean existsById(String id) {
        return flows.containsKey(id);
    }

    @Override
    public FlowEntity save(FlowEntity flow) {
        if (flow.getId() == null) {
            flow.setId(UUID.randomUUID().toString());
        }
        flow.setUpdatedAt(Instant.now());
        flows.put(flow.getId(), flow);
        return flow;
    }

    @Override
    public void deleteById(String id) {
        flows.remove(id);
    }

    @Override
    public long count() {
        return flows.size();
    }
}
