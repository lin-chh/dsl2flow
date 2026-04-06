package com.workflowbuilder.api.domain.repository;

import com.workflowbuilder.api.domain.entity.FlowEntity;

import java.util.List;
import java.util.Optional;

/**
 * Repository interface for FlowEntity.
 * Abstracts persistence operations to allow for different implementations
 * (in-memory, H2, PostgreSQL, etc.) without affecting service layer.
 */
public interface FlowRepository {

    /**
     * Find all flows.
     */
    List<FlowEntity> findAll();

    /**
     * Find a flow by its ID.
     */
    Optional<FlowEntity> findById(String id);

    /**
     * Check if a flow with the given ID exists.
     */
    boolean existsById(String id);

    /**
     * Save a flow (create or update).
     */
    FlowEntity save(FlowEntity flow);

    /**
     * Delete a flow by its ID.
     */
    void deleteById(String id);

    /**
     * Count total number of flows.
     */
    long count();
}
